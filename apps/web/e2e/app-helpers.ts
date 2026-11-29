import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { devices, expect, type Browser, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { ADMIN_EMAIL, ADMIN_PASSWORD, csrfHeaders } from './growth-helpers';
import { totp } from './totp';

// Shared steps for the feature 011 e2e specs (the `phone` Playwright project, T003/T004): signing in
// on a phone, the installed app and the iPhone emulated with init scripts, a fake Contact Picker,
// layout checks and contact cards made per run (unique numbers on every run).
export const PHONE = devices['Pixel 7'];
/** In the phone project, a bare browser.newContext() takes the phone settings too; a computer needs its own. */
export const COMPUTER = devices['Desktop Chrome'];
export const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
export const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url));

/** A customer message through the mock inbound CLI (as the 002 specs do). */
export const mockInbound = (args: string) => execSync(`npm run mock:inbound -- ${args}`, { cwd: REPO_ROOT, stdio: 'ignore' });

export { ADMIN_EMAIL, ADMIN_PASSWORD, csrfHeaders };

/** Signs in on the phone; phone-sized screens and the installed app land on /m (T022). */
/** On the sign-in page and ready for typing: its button is enabled only once the page runs. */
export async function onLoginPage(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeEnabled({ timeout: 15_000 });
}

export async function signInOnPhone(page: Page, email = ADMIN_EMAIL, password = ADMIN_PASSWORD, totpSecret?: string): Promise<void> {
  await page.goto('/login');
  await onLoginPage(page);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  if (totpSecret) {
    await page.getByLabel('Code from your app').fill(totp(totpSecret));
    await page.getByRole('button', { name: 'Sign in' }).click();
  }
  await expect(page).toHaveURL(/\/m(\/|\?|$)/);
}

/** Makes the page report display-mode: standalone, as the installed app does. */
export async function asInstalledApp(target: Page | BrowserContext): Promise<void> {
  await target.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    window.matchMedia = (query: string): MediaQueryList => {
      if (!/display-mode:\s*standalone/.test(query)) return original(query);
      const list = {
        matches: true,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      };
      return list as unknown as MediaQueryList;
    };
  });
}

/** A page in a new iPhone-sized context with Safari's user agent (the engine stays Chromium). */
export async function asIphone(browser: Browser, options: { installed?: boolean } = {}): Promise<Page> {
  const context = await browser.newContext({
    userAgent: IPHONE_UA,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
    // Headless Chromium answers 'denied' without it, which hides the alerts flow.
    permissions: ['notifications'],
  });
  if (options.installed) {
    await asInstalledApp(context);
    await context.addInitScript(() => Object.defineProperty(navigator, 'standalone', { configurable: true, value: true }));
  }
  return context.newPage();
}

/**
 * Answers one GET API path from the page itself. Routes do not see requests from pages a service
 * worker controls (Playwright issue 1090), and the phone app's pages are controlled.
 */
export async function answerApiGet(target: Page | BrowserContext, path: string, body: unknown): Promise<void> {
  await target.addInitScript(
    ({ path: wanted, json }) => {
      const original = window.fetch.bind(window);
      window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
        if (method === 'GET' && new URL(url, window.location.href).pathname === wanted) {
          return new Response(JSON.stringify(json), { status: 200, headers: { 'content-type': 'application/json' } });
        }
        return original(input, init);
      };
    },
    { path, json: body },
  );
}

/**
 * The query keys the phone keeps for the signed-in member (IndexedDB `wbm-app-<id>`, store
 * `query-cache`). The database is only read when it exists, so the check never creates it.
 */
export async function phoneCacheKeys(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const member = window.localStorage.getItem('wbm-app-user');
    const name = `wbm-app-${member}`;
    if (!member || !(await indexedDB.databases()).some((db) => db.name === name)) return [];
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      if (!db.objectStoreNames.contains('query-cache')) return [];
      const stored = await new Promise<{ clientState?: { queries?: Array<{ queryKey: unknown[] }> } } | undefined>((resolve, reject) => {
        const request = db.transaction('query-cache').objectStore('query-cache').get('client');
        request.onsuccess = () => resolve(request.result as never);
        request.onerror = () => reject(request.error);
      });
      return (stored?.clientState?.queries ?? []).map((query) => JSON.stringify(query.queryKey));
    } finally {
      db.close();
    }
  });
}

/** What the phone app holds right now, for failure messages of the offline checks. */
export async function phoneState(page: Page): Promise<string> {
  const page_ = await page.evaluate(async () => {
    const shellCaches = (await caches.keys()).filter((key) => key.startsWith('wbm-shell'));
    const shellPaths = (await Promise.all(shellCaches.map(async (key) => (await (await caches.open(key)).keys()).map((r) => new URL(r.url).pathname)))).flat();
    return {
      url: window.location.pathname,
      controller: navigator.serviceWorker.controller ? 'yes' : 'no',
      reactStarted: Object.keys(document).some((key) => key.startsWith('__reactContainer')),
      waiting: document.querySelector('[data-testid="app-loading"]')?.getAttribute('data-waiting') ?? null,
      member: window.localStorage.getItem('wbm-app-user'),
      databases: (await indexedDB.databases()).map((db) => db.name),
      caches: await caches.keys(),
      shellPaths,
    };
  });
  const keys = await phoneCacheKeys(page).catch((e: unknown) => [`(unreadable: ${(e as Error).message})`]);
  return JSON.stringify({ ...page_, keptQueries: keys.length, keptKeys: keys.slice(0, 12) });
}

/** A new phone context (Pixel 7), for a second member in the same test. */
export async function newPhonePage(browser: Browser): Promise<Page> {
  return (await browser.newContext({ ...PHONE })).newPage();
}

/** Defines navigator.contacts.select, answering the given people as the Contact Picker does. */
export async function fakeContactPicker(page: Page, people: Array<{ name: string[]; tel: string[] }>): Promise<void> {
  await page.addInitScript((list) => {
    Object.defineProperty(navigator, 'contacts', {
      configurable: true,
      value: { select: async () => list, getProperties: async () => ['name', 'tel'] },
    });
  }, people);
}

export async function expectNoSideScroll(page: Page): Promise<void> {
  const size = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(size.scroll, 'the page must not scroll sideways').toBeLessThanOrEqual(size.client);
}

/** Tap targets are at least 44 by 44 points (FR-009). */
export async function expectTapTarget(locator: Locator): Promise<void> {
  const box = await locator.boundingBox();
  expect(box, 'the tap target is visible').not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
}

/** Unique UAE numbers for this run: a mobile (+97150…) and a Dubai landline (+9714[2-8]…). */
export function uniqueNumbers(seed = Date.now()): { mobile: (n: number) => string; landline: (n: number) => string } {
  const base = String(seed).slice(-6);
  return {
    mobile: (n: number) => `+97150${base}${n}`,
    landline: (n: number) => `+9714${2 + (n % 7)}${base}`,
  };
}

const quotedPrintable = (text: string) =>
  [...Buffer.from(text, 'utf8')].map((byte) => `=${byte.toString(16).toUpperCase().padStart(2, '0')}`).join('');

/** A vCard 2.1 file as Android phones export it: quoted-printable UTF-8 names, CELL and HOME numbers. */
export function vcard21(people: Array<{ name: string; mobile?: string; landline?: string }>): Buffer {
  const cards = people.map((p) =>
    [
      'BEGIN:VCARD',
      'VERSION:2.1',
      `N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:;${quotedPrintable(p.name)};;;`,
      `FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:${quotedPrintable(p.name)}`,
      ...(p.mobile ? [`TEL;CELL:${p.mobile}`] : []),
      ...(p.landline ? [`TEL;HOME:${p.landline}`] : []),
      'END:VCARD',
    ].join('\r\n'),
  );
  return Buffer.from(`${cards.join('\r\n')}\r\n`, 'utf8');
}

/** A vCard 3.0 file as iCloud exports it. */
export function vcard30(people: Array<{ name: string; mobile: string }>): Buffer {
  const cards = people.map((p) =>
    ['BEGIN:VCARD', 'VERSION:3.0', `N:${p.name};;;;`, `FN:${p.name}`, `TEL;type=CELL;type=VOICE;type=pref:${p.mobile}`, 'END:VCARD'].join('\r\n'),
  );
  return Buffer.from(`${cards.join('\r\n')}\r\n`, 'utf8');
}

export const MEMBER_PASSWORD = 'E2e-Phone-Member-Pass-1';

/** Invites a member on the admin's computer; they accept in a computer-sized context (as 010's spec does). */
export async function inviteMember(admin: Page, browser: Browser, email: string, name: string, role: 'AGENT' | 'MANAGER' = 'AGENT'): Promise<Page> {
  await admin.goto('/settings/team');
  await admin.getByRole('button', { name: 'Invite member' }).click();
  await admin.getByLabel('E-mail').fill(email);
  await admin.getByLabel('Role', { exact: true }).selectOption(role);
  await admin.getByRole('button', { name: 'Create invitation' }).click();
  const link = await admin.getByLabel('Invitation link').inputValue();
  await admin.keyboard.press('Escape');
  const member = await (await browser.newContext({ ...COMPUTER })).newPage();
  await member.goto(link);
  await member.getByLabel('Your name').fill(name);
  await member.getByLabel('Password (at least 12 characters)').fill(MEMBER_PASSWORD);
  await member.getByLabel('Repeat password').fill(MEMBER_PASSWORD);
  await member.getByRole('button', { name: 'Create my account' }).click();
  await expect(member).toHaveURL(/\/campaigns/);
  return member;
}

/** The admin on a computer-sized page (the dashboard). */
export async function adminOnComputer(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext({ ...COMPUTER })).newPage();
  await page.goto('/login');
  await page.getByLabel('Email').fill(ADMIN_EMAIL);
  await page.getByLabel('Password').fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/campaigns/);
  return page;
}

/** A connected mock number with synced templates (as the 002 specs do). */
export async function connectMockNumber(page: Page, prefix: string, suffix: string): Promise<{ phoneNumberId: string; wabaId: string; numberId: string; label: string }> {
  const headers = await csrfHeaders(page);
  const phoneNumberId = `7${prefix.length}${suffix}`;
  const wabaId = `MOCK_WABA_${prefix.replace(/\W/g, '')}${suffix}`;
  const label = `${prefix} ${suffix}`;
  const connect = await page.request.post('/api/numbers', { headers, data: { label, wabaId, phoneNumberId, accessToken: 'mock-token' } });
  expect(connect.status()).toBe(201);
  const numberId = ((await connect.json()) as { id: string }).id;
  expect((await page.request.post('/api/templates/sync', { headers })).ok()).toBe(true);
  return { phoneNumberId, wabaId, numberId, label };
}

/** The approved order_confirmation template of a mock account (BODY.1 and BODY.2), once synced. */
export async function syncedTemplate(page: Page, wabaId: string, name = 'order_confirmation'): Promise<{ id: string; name: string }> {
  let template: { id: string; name: string } | undefined;
  await expect(async () => {
    const list = (await (await page.request.get(`/api/templates?wabaId=${wabaId}&status=APPROVED`)).json()) as Array<{ id: string; name: string }>;
    template = list.find((t) => t.name === name);
    expect(template).toBeDefined();
  }).toPass({ timeout: 45_000 });
  return template!;
}
