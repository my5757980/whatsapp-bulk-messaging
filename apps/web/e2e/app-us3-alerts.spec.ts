import { expect, test, type Page, type Response } from '@playwright/test';
import { answerApiGet, asInstalledApp, asIphone, csrfHeaders, signInOnPhone } from './app-helpers';
import { collectDiagnostics } from './diagnostics';

// T032 (feature 011, quickstart US3): the alert kinds and hidden text, alert devices with their kind and
// platform, and the iPhone rule. Headless browsers have no push service, so devices are registered
// through the API as in feature 002; sending alerts is covered by app-alerts.int-spec.ts.
const KEYS = { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' };
test.use({ permissions: ['notifications'] });

const savedPrefs = (res: Response) => res.url().endsWith('/api/me/notification-preferences') && res.request().method() === 'PUT';

/** Sets a switch, waiting for the save. */
async function setSwitch(page: Page, label: string, on: boolean): Promise<void> {
  const box = page.getByLabel(label, { exact: true });
  await expect(box).toBeEnabled();
  if ((await box.isChecked()) === on) return;
  await Promise.all([page.waitForResponse(savedPrefs), box.click()]);
  if (on) await expect(box).toBeChecked();
  else await expect(box).not.toBeChecked();
}

test('US3: alert kinds, hidden text and devices on the phone', async ({ page }) => {
  const suffix = String(Date.now()).slice(-8);
  await asInstalledApp(page);
  await signInOnPhone(page);
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('button', { name: 'Alerts', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Alerts' })).toBeVisible();

  await setSwitch(page, 'Messages in other chats', false);
  await setSwitch(page, 'Hide message text', true);
  await page.reload();
  await expect(page.getByLabel('Messages in other chats', { exact: true })).not.toBeChecked();
  await expect(page.getByLabel('Hide message text', { exact: true })).toBeChecked();
  await expect(page.getByLabel('New chats', { exact: true })).toBeChecked();

  // The computer's alerts page shows the same switches.
  await page.goto('/account/notifications');
  await expect(page.getByLabel('Messages in other chats', { exact: true })).not.toBeChecked();
  await expect(page.getByLabel('Hide message text', { exact: true })).toBeChecked();
  await setSwitch(page, 'Messages in other chats', true);
  await setSwitch(page, 'Hide message text', false);

  // A phone registered as the installed app shows with its kind and platform.
  const label = `E2E phone ${suffix}`;
  const registered = await page.request.post('/api/me/push-devices', {
    headers: await csrfHeaders(page),
    data: { endpoint: `https://push.example.test/app-e2e/${suffix}`, keys: KEYS, label, kind: 'APP', platform: 'android' },
  });
  expect(registered.status()).toBe(201);
  await page.goto('/m/more/alerts');
  const device = page.getByTestId('push-device').filter({ hasText: label });
  await expect(device).toContainText('App · Android');
  await device.getByRole('button', { name: 'Pause' }).click();
  await expect(device).toContainText('Paused');
  await device.getByRole('button', { name: 'Remove' }).click();
  await expect(device).toHaveCount(0);

  // At most 5 devices (the 002 rule).
  const headers = await csrfHeaders(page);
  const existing = ((await (await page.request.get('/api/me/push-devices')).json()) as unknown[]).length;
  const added: string[] = [];
  for (let i = existing; i < 5; i++) {
    const res = await page.request.post('/api/me/push-devices', { headers, data: { endpoint: `https://push.example.test/app-e2e/${suffix}-${i}`, keys: KEYS } });
    expect(res.status()).toBe(201);
    added.push(((await res.json()) as { id: string }).id);
  }
  const sixth = await page.request.post('/api/me/push-devices', { headers, data: { endpoint: `https://push.example.test/app-e2e/${suffix}-6`, keys: KEYS } });
  expect(sixth.status()).toBe(422);
  expect(((await sixth.json()) as { code: string }).code).toBe('DEVICE_LIMIT');
  for (const id of added) await page.request.delete(`/api/me/push-devices/${id}`, { headers });
});

test('US3: iPhone alerts need the app on the home screen', async ({ browser }) => {
  const safari = await asIphone(browser);
  await signInOnPhone(safari);
  await safari.goto('/m/more/alerts');
  await expect(safari.getByTestId('alerts-blocker')).toContainText('Add to Home Screen');
  await expect(safari.getByRole('button', { name: 'Turn on alerts' })).toHaveCount(0);
  await safari.context().close();

  // In the installed app the explanation comes first (iPhone asks only once). The push key is answered
  // in the page, since CI runs without one and the worker-controlled page bypasses routes.
  const app = await asIphone(browser, { installed: true });
  await answerApiGet(app, '/api/push/vapid-public-key', { publicKey: KEYS.p256dh });
  // The screen only checks that the push interfaces exist; headless Chromium may leave one out. Its
  // contexts also answer "denied" for notifications even when granted; an iPhone not asked yet says
  // "default".
  await app.addInitScript(() => {
    if (!('PushManager' in window)) Object.defineProperty(window, 'PushManager', { configurable: true, value: class PushManager {} });
    if ('Notification' in window) Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'default' });
  });
  const diag = collectDiagnostics(app);
  await signInOnPhone(app);
  await app.goto('/m/more/alerts');
  await diag.check(() => expect(app.getByRole('button', { name: 'Continue' })).toBeVisible({ timeout: 15_000 }));
  await app.getByRole('button', { name: 'Continue' }).click();
  await expect(app.getByRole('button', { name: 'Turn on alerts' })).toBeVisible();
  await app.context().close();
});
