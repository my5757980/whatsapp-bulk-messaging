import { expect, test, type Page } from '@playwright/test';
import { adminOnComputer, asInstalledApp, asIphone, inviteMember, MEMBER_PASSWORD, onLoginPage, signInOnPhone } from './app-helpers';
import { collectDiagnostics } from './diagnostics';
import { totp } from './totp';

// T018 (feature 011, quickstart US1): the manifest, icons and worker; the install offer on Android and
// the Share-menu steps on iPhone; signing in from the installed app with two-factor sign-in.

/** Fires the event Chrome sends when the app can be installed; prompt() is recorded on window. */
async function offerInstall(page: Page): Promise<void> {
  await page.evaluate(() => {
    const state = window as unknown as { __installPrompted?: boolean };
    state.__installPrompted = false;
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: async () => {
        state.__installPrompted = true;
      },
      userChoice: Promise.resolve({ outcome: 'dismissed' as const }),
    });
    window.dispatchEvent(event);
  });
}
const prompted = (page: Page) => page.evaluate(() => (window as unknown as { __installPrompted?: boolean }).__installPrompted === true);

test('US1: the manifest, the icons and the service worker', async ({ page }) => {
  // The e2e web server runs `next dev`: the worker's install fetches every chunk of the phone shell, and
  // each one may compile first, so the install can take a while on a busy runner.
  test.setTimeout(180_000);
  const manifest = await page.request.get('/manifest.webmanifest');
  expect(manifest.ok()).toBe(true);
  const body = (await manifest.json()) as {
    name: string;
    id: string;
    start_url: string;
    scope: string;
    display: string;
    theme_color: string;
    icons: Array<{ src: string; sizes: string; purpose: string }>;
  };
  expect(body).toMatchObject({ id: '/m', start_url: '/m', scope: '/', display: 'standalone' });
  expect(body.name).toBe(process.env.APP_NAME?.trim() || 'WhatsApp Platform');
  expect(body.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
  expect(body.icons.map((icon) => icon.purpose)).toEqual(['any', 'any', 'maskable']);
  for (const icon of body.icons) {
    const res = await page.request.get(icon.src);
    expect(res.headers()['content-type']).toContain('image/png');
    const png = await res.body();
    const size = Number(icon.sizes.split('x')[0]);
    // PNG width and height sit at bytes 16-23 of the IHDR chunk.
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
  }
  const worker = await page.request.get('/sw.js');
  expect(worker.ok()).toBe(true);
  expect(worker.headers()['cache-control']).toContain('no-cache');
  expect(worker.headers()['content-security-policy']).toBe("default-src 'self'; script-src 'self'");

  await signInOnPhone(page);
  await expect(page.getByRole('heading', { name: 'Chats' })).toBeVisible();
  await expect.poll(() => page.evaluate(async () => Boolean(await navigator.serviceWorker.getRegistration('/'))), { timeout: 30_000 }).toBe(true);
  // Registered is not yet active: the worker first caches the app shell. A reload before it is active
  // is not controlled, so wait until it is (feature 013 round 8: the reload raced the install).
  await expect
    .poll(() => page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration('/'))?.active)), { timeout: 60_000 })
    .toBe(true);
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 30_000 }).toBe(true);
  await expect(page.getByRole('heading', { name: 'Chats' })).toBeVisible();
});

test('US1: Android offers Install app on the sign-in page and in the app', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByLabel('Email')).toBeVisible();
  const install = page.getByTestId('sign-in-install').getByRole('button', { name: 'Install app' });
  await expect
    .poll(
      async () => {
        await offerInstall(page);
        return install.isVisible();
      },
      { timeout: 15_000 },
    )
    .toBe(true);
  await install.click();
  await expect.poll(() => prompted(page)).toBe(true);

  await signInOnPhone(page);
  const banner = page.getByTestId('install-banner').getByRole('button', { name: 'Install app' });
  await expect
    .poll(
      async () => {
        await offerInstall(page);
        return banner.isVisible();
      },
      { timeout: 15_000 },
    )
    .toBe(true);
});

test('US1: iPhone shows the Share-menu steps, and nothing once installed', async ({ browser }) => {
  const safari = await asIphone(browser);
  await safari.goto('/login');
  await expect(safari.getByTestId('ios-install-steps')).toBeVisible();
  await expect(safari.getByTestId('ios-install-steps')).toContainText('Add to Home Screen');
  await safari.context().close();

  const installed = await asIphone(browser, { installed: true });
  await installed.goto('/login');
  await expect(installed.getByLabel('Email')).toBeVisible();
  await expect(installed.getByTestId('ios-install-steps')).toHaveCount(0);
  await installed.context().close();
});

test('US1: signing in from the installed app with two-factor sign-in, and signing out', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const suffix = Date.now().toString().slice(-6);
  const diag = collectDiagnostics(page);

  // A member turns on two-factor sign-in on a computer.
  const admin = await adminOnComputer(browser);
  const email = `app.tfa.${suffix}@company.test`;
  const member = await inviteMember(admin, browser, email, `App Two Factor ${suffix}`);
  await member.goto('/account/two-factor');
  await member.getByRole('button', { name: 'Turn on two-factor sign-in' }).click();
  const secret = (await member.getByTestId('totp-secret').textContent())!.trim();
  await member.getByLabel('Code from your app').fill(totp(secret));
  await member.getByRole('button', { name: 'Confirm' }).click();
  await member.getByRole('button', { name: 'I saved my codes' }).click();
  await expect(member.getByTestId('two-factor-status')).toHaveText('On');
  await member.context().close();
  await admin.context().close();

  // The installed app asks to sign in, and the password alone never opens it.
  await asInstalledApp(page);
  await page.goto('/m');
  await onLoginPage(page);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(MEMBER_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await diag.check(() => expect(page.getByText('Enter the 6-digit code from your authenticator app.')).toBeVisible({ timeout: 10_000 }));
  await page.goto('/m');
  await onLoginPage(page);

  // With the code it lands on live chat.
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(MEMBER_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByLabel('Code from your app').fill(totp(secret, 1));
  await page.getByRole('button', { name: 'Sign in' }).click();
  await diag.check(() => expect(page).toHaveURL(/\/m(\/|\?|$)/));
  await expect(page.getByRole('heading', { name: 'Chats' })).toBeVisible();

  // Reopening keeps the session; signing out asks to sign in again.
  await page.goto('/m');
  await expect(page.getByRole('heading', { name: 'Chats' })).toBeVisible();
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto('/m');
  await expect(page).toHaveURL(/\/login/);
});
