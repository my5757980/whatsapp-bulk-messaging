import { expect, test, type Page } from '@playwright/test';
import { connectMockNumber, PHONE, signInOnPhone } from './app-helpers';
import { csrfHeaders, LINK_BASE, signInAsAdmin } from './growth-helpers';

// T082 (feature 012, US6, FR-029-FR-031): the public pages and the phone app share the identity, and their
// behaviour stays as it was.
// - the unknown and turned-off link pages carry the logo mark and palette and keep their wording;
// - the QR poster prints without the app frame;
// - the website button starts in the new palette, and a chosen colour still wins;
// - the phone screens show the logo and the tokens, and the offline banner still comes and goes.

// The Relay colours (feature 013, DESIGN.md): text #13252b and lagoon #0e6b66.
const INK_TEXT = 'rgb(19, 37, 43)';
const LAGOON = 'rgb(14, 107, 102)';

async function expectLinkPage(page: Page, title: string, wording: RegExp): Promise<void> {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  await expect(page.locator('main')).toContainText(wording);
  await expect(page.locator('svg[data-logo-mark]')).toBeVisible();
  const look = await page.evaluate(() => {
    const heading = getComputedStyle(document.querySelector('h1')!);
    const card = getComputedStyle(document.querySelector('main')!);
    return { color: heading.color, card: card.backgroundColor, radius: card.borderTopLeftRadius };
  });
  expect(look).toEqual({ color: INK_TEXT, card: 'rgb(255, 255, 255)', radius: '20px' });
  // Nothing loaded from anywhere (CSP default-src 'none').
  expect(await page.evaluate(() => performance.getEntriesByType('resource').length)).toBe(0);
}

test('link pages carry the identity and keep their wording', async ({ page }) => {
  for (const path of ['', '/c', '/a']) {
    const res = await page.goto(`${LINK_BASE}${path}/zzzzzzzzzzzz`);
    expect(res?.status(), `${path || '/'} unknown`).toBe(404);
    await expectLinkPage(page, 'This link is not available', /The link may be mistyped or no longer in use/);
  }

  // A chat link the business turned off.
  const app = await page.context().newPage();
  await signInAsAdmin(app);
  const headers = await csrfHeaders(app);
  const suffix = String(Date.now()).slice(-7);
  const { numberId } = await connectMockNumber(app, 'Public', suffix);
  const created = await app.request.post('/api/chat-links', { headers, data: { name: `Counter ${suffix}`, numberId, message: 'Hello from the counter' } });
  expect(created.status()).toBe(201);
  const link = (await created.json()) as { id: string; shortUrl: string };
  expect((await app.request.patch(`/api/chat-links/${link.id}`, { headers, data: { status: 'OFF' } })).ok()).toBe(true);
  await app.close();
  await page.goto(link.shortUrl);
  await expectLinkPage(page, 'This chat link is no longer in use', /The business has turned this link off/);
});

test('the QR poster prints without the app frame', async ({ page }) => {
  await signInAsAdmin(page);
  const headers = await csrfHeaders(page);
  const suffix = String(Date.now()).slice(-7);
  const { numberId } = await connectMockNumber(page, 'Poster', suffix);
  const created = await page.request.post('/api/chat-links', { headers, data: { name: `Poster ${suffix}`, numberId, message: 'Hello' } });
  expect(created.status()).toBe(201);
  const { id } = (await created.json()) as { id: string };
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/campaigns/chat-links/${id}/poster`);
  await expect(page.getByTestId('chat-link-poster')).toContainText('Chat with us on WhatsApp');
  await expect(page.getByRole('complementary', { name: 'Main menu' })).toBeVisible();

  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('complementary', { name: 'Main menu' })).toBeHidden();
  await expect(page.getByRole('button', { name: 'Print' })).toBeHidden();
  await expect(page.getByTestId('chat-link-poster')).toBeVisible();
  const moving = await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === 'running').length);
  expect(moving, 'no motion on paper').toBe(0);
});

test('the website button starts in the new palette, and a chosen colour still wins', async ({ page }) => {
  await signInAsAdmin(page);
  await page.goto('/website-button/new');
  await expect(page.getByLabel('Button colour')).toHaveValue('#0e6b66');
  const button = page.frameLocator('[data-testid="widget-preview"]').locator('.open');
  await expect.poll(() => button.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(LAGOON);

  await page.getByLabel('Button colour').fill('#aa3311');
  await expect.poll(() => button.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(170, 51, 17)');
});

test('the phone app shows the logo and the tokens, and the offline banner still works', async ({ browser }) => {
  const context = await browser.newContext({ ...PHONE });
  const phone = await context.newPage();
  await signInOnPhone(phone);
  await phone.goto('/m/chats');
  const header = phone.locator('header').first();
  await expect(header.locator('svg').first()).toBeVisible();
  await expect(header.getByRole('heading', { level: 1 })).toBeVisible();
  const active = phone.getByRole('navigation', { name: 'App sections' }).locator('[aria-current="page"] span').first();
  const tokens = await phone.evaluate(() => {
    const probe = document.createElement('div');
    probe.className = 'bg-primary-soft text-primary';
    document.body.append(probe);
    const style = getComputedStyle(probe);
    const result = { soft: style.backgroundColor, primary: style.color };
    probe.remove();
    return result;
  });
  await expect.poll(() => active.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(tokens.soft);

  await context.setOffline(true);
  await expect(phone.getByTestId('offline-banner')).toBeVisible();
  await context.setOffline(false);
  await expect(phone.getByTestId('offline-banner')).toHaveCount(0);
  await context.close();
});
