import { expect, test } from '@playwright/test';
import { adminOnComputer, connectMockNumber, inviteMember, MEMBER_PASSWORD, mockInbound, phoneCacheKeys, phoneState, signInOnPhone } from './app-helpers';
import { collectDiagnostics } from './diagnostics';

// T038 (feature 011, quickstart US4): the app opens offline with the last loaded chats, keeps the
// draft, refreshes by itself when the connection returns, never sends twice, and leaves nothing for
// the next member after signing out.
test('US4: offline reading, drafts, safe sends and signing out on a shared phone', async ({ page, context, browser }) => {
  test.setTimeout(300_000);
  const suffix = String(Date.now()).slice(-7);
  const diag = collectDiagnostics(page);
  // In development a Next.js page cannot start without the dev server, so reopening from what the phone
  // kept cuts the network inside the page (the API and the online flag), while the worker's own offline
  // answer is checked in a second tab with the browser offline. Production opening on real phones is in
  // the release checklist.
  await page.addInitScript(() => {
    const cut = () => window.localStorage.getItem('wbm-e2e-offline') === '1';
    const native = Object.getOwnPropertyDescriptor(Navigator.prototype, 'onLine')!.get!;
    Object.defineProperty(Navigator.prototype, 'onLine', {
      configurable: true,
      get(this: Navigator) {
        return !cut() && (native.call(this) as boolean);
      },
    });
    const original = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (cut() && new URL(url, window.location.href).pathname.startsWith('/api/')) return Promise.reject(new TypeError('Failed to fetch'));
      return original(input, init);
    };
  });
  const admin = await adminOnComputer(browser);
  const nextEmail = `phone.next.${suffix}@company.test`;
  await (await inviteMember(admin, browser, nextEmail, `Next Member ${suffix}`)).context().close();
  await admin.context().close();

  await signInOnPhone(page);
  // The worker controls the page before the screens to keep are loaded, so their files come through it.
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 30_000 }).toBe(true);
  const { phoneNumberId } = await connectMockNumber(page, 'App offline', suffix);
  const first = `Offline One ${suffix}`;
  const second = `Offline Two ${suffix}`;
  mockInbound(`--from +97152${suffix} --name "${first}" --text "First question" --phone-number-id ${phoneNumberId}`);
  mockInbound(`--from +97154${suffix} --name "${second}" --text "Second question" --phone-number-id ${phoneNumberId}`);

  // Online: the list and both chats are loaded once; the worker controls the page.
  await page.goto('/m/chats');
  const rowOf = (name: string) => page.getByTestId('conversation-row').filter({ hasText: name });
  await diag.check(() => expect(rowOf(first)).toBeVisible({ timeout: 20_000 }));
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 30_000 }).toBe(true);
  await rowOf(second).click();
  await expect(page.getByTestId('timeline')).toContainText('Second question');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await rowOf(first).click();
  await expect(page.getByTestId('timeline')).toContainText('First question');
  const firstChatId = page.url().split('/').pop()!;
  // The phone keeps the member, the chat list and the opened chat (FR-017).
  await diag.check(
    () =>
      expect
        .poll(() => phoneCacheKeys(page), { timeout: 10_000 })
        .toEqual(expect.arrayContaining(['["me"]', `["inbox","conversation","${firstChatId}"]`, `["inbox","items","${firstChatId}"]`])),
    () => phoneState(page),
  );

  // Offline: the banner, readable chats, and sending disabled with a reason.
  await context.setOffline(true);
  await expect(page.getByTestId('offline-banner')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send', exact: true })).toBeDisabled();
  await expect(page.getByTestId('composer-status')).toContainText('You are offline');
  await page.getByLabel('Reply').fill('Typed without a connection');
  await page.waitForTimeout(1_000);

  // Offline, the worker answers any app screen with the kept frame (a second tab; the live one stays).
  const probe = await context.newPage();
  await probe.goto(`/m/chats/${firstChatId}`);
  await expect(probe.getByTestId('app-loading')).toBeAttached();
  await probe.close();

  // Reopening without a connection shows the frame, the chat and the draft from the phone.
  await context.setOffline(false);
  await page.evaluate(() => window.localStorage.setItem('wbm-e2e-offline', '1'));
  const reopened = Date.now();
  await page.reload();
  await diag.check(
    () => expect(page.getByTestId('timeline')).toContainText('First question', { timeout: 10_000 }),
    () => phoneState(page),
  );
  expect(Date.now() - reopened).toBeLessThan(10_000);
  await expect(page.getByTestId('offline-banner')).toBeVisible();
  await expect(page.getByLabel('Reply')).toHaveValue('Typed without a connection');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(rowOf(second)).toBeVisible();
  await rowOf(first).click();

  // A customer writes meanwhile; back online, the chat shows it without a reload (SC-006).
  mockInbound(`--from +97152${suffix} --name "${first}" --text "Are you there?" --phone-number-id ${phoneNumberId}`);
  await page.evaluate(() => {
    window.localStorage.removeItem('wbm-e2e-offline');
    window.dispatchEvent(new Event('online'));
  });
  await expect(page.getByTestId('offline-banner')).toHaveCount(0, { timeout: 10_000 });
  await diag.check(() => expect(page.getByTestId('timeline')).toContainText('Are you there?', { timeout: 15_000 }));

  // The draft is sent once.
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByTestId('timeline').getByText('Typed without a connection')).toHaveCount(1);
  await expect(page.getByLabel('Reply')).toHaveValue('');

  // A send whose answer the connection lost (the server got it) shows Not sent; the retry sends it once.
  // The page's fetch drops the answer: routes do not see requests from worker-controlled pages.
  await page.evaluate(() => {
    const original = window.fetch.bind(window);
    let armed = true;
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const response = await original(input, init);
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (armed && init?.method === 'POST' && /\/api\/inbox\/conversations\/[^/]+\/messages$/.test(new URL(url, window.location.href).pathname)) {
        armed = false;
        throw new TypeError('Failed to fetch');
      }
      return response;
    };
  });
  await page.getByLabel('Reply').fill('Sent after a retry');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await diag.check(() => expect(page.getByTestId('send-failed')).toBeVisible());
  await page.getByTestId('send-failed').getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByTestId('send-failed')).toHaveCount(0);
  await expect(page.getByTestId('timeline').getByText('Sent after a retry')).toHaveCount(1);

  // Signing out removes this member's phone data; the next member gets only their own.
  const firstMember = await page.evaluate(() => window.localStorage.getItem('wbm-app-user'));
  expect(firstMember).toBeTruthy();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  const afterSignOut = await page.evaluate(async () => (await indexedDB.databases()).map((db) => db.name));
  expect(afterSignOut).not.toContain(`wbm-app-${firstMember}`);

  await signInOnPhone(page, nextEmail, MEMBER_PASSWORD);
  const nextId = ((await (await page.request.get('/api/auth/me')).json()) as { id: string }).id;
  await expect.poll(() => page.evaluate(() => window.localStorage.getItem('wbm-app-user'))).toBe(nextId);
  const databases = await page.evaluate(async () => (await indexedDB.databases()).map((db) => db.name).filter((name) => name?.startsWith('wbm-app-')));
  expect(databases.every((name) => name === `wbm-app-${nextId}`)).toBe(true);
});
