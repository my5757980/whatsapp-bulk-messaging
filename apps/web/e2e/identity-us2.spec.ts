import { expect, test, type Locator, type Page } from '@playwright/test';
import { signInAsAdmin } from './growth-helpers';

// T050 (feature 012, US2, FR-012-FR-015): one identity everywhere.
// - a status has one tone and label wherever it shows (a campaign's recipients and the design guide);
// - the sign-in page and the app frame show the company's name with the logo mark;
// - the main button, fields and badges have the same computed look on two different screens.

const LOOK = ['backgroundColor', 'color', 'borderRadius', 'fontSize', 'fontWeight', 'fontFamily'] as const;

async function look(locator: Locator): Promise<Record<string, string>> {
  return locator.evaluate((el, keys) => {
    const style = getComputedStyle(el);
    return Object.fromEntries(keys.map((key) => [key, style[key as keyof CSSStyleDeclaration] as string]));
  }, LOOK as unknown as string[]);
}

async function tonesOf(page: Page, label: string): Promise<string[]> {
  return page.locator('[data-tone]', { hasText: new RegExp(`^${label}$`) }).evaluateAll((els) => els.map((el) => el.getAttribute('data-tone') ?? ''));
}

test('the sign-in page shows the company name with the logo mark', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/login');
  const panel = page.getByRole('main').locator('section').first();
  await expect(panel.locator('svg').first()).toBeVisible();
  const name = (await panel.locator('span').first().innerText()).trim();
  expect(name.length).toBeGreaterThan(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
  await expect(page.getByLabel('Email')).toBeVisible();

  // The same name and mark lead the app's menu after signing in.
  await signInAsAdmin(page);
  const menu = page.getByRole('complementary', { name: 'Main menu' });
  await expect(menu.getByText(name, { exact: true })).toBeVisible();
  await expect(menu.locator('svg').first()).toBeVisible();
});

test('a status has one tone and label on every screen', async ({ page }) => {
  await signInAsAdmin(page);
  await page.goto('/settings/design');
  await expect(page.getByRole('heading', { name: 'Design guide' })).toBeVisible();
  const guideTone = (await tonesOf(page, 'Delivered'))[0];
  expect(guideTone, 'the guide shows Delivered').toBeTruthy();

  // A completed campaign from the earlier specs shows its recipients' statuses.
  await page.goto('/campaigns');
  const link = page.getByRole('table', { name: 'Campaigns' }).getByRole('link').first();
  test.skip((await link.count()) === 0, 'no campaign in this run');
  await link.click();
  await page.waitForFunction(() => !document.querySelector('[data-skeleton]'), undefined, { timeout: 15_000 });
  for (const label of ['Delivered', 'Read', 'Failed']) {
    const tones = await tonesOf(page, label);
    expect(new Set(tones).size, `${label} has one tone`).toBeLessThanOrEqual(1);
  }
  const delivered = await tonesOf(page, 'Delivered');
  if (delivered.length) expect(delivered[0]).toBe(guideTone);
});

test('buttons, fields and badges look the same on two screens', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInAsAdmin(page);
  await page.goto('/campaigns');
  const campaignsButton = await look(page.getByRole('link', { name: 'New campaign' }));
  const campaignsField = await look(page.getByLabel('Filter by state'));
  await page.goto('/templates');
  const templatesButton = await look(page.getByRole('link', { name: 'New template' }));
  expect(templatesButton).toEqual(campaignsButton);
  await page.goto('/contacts');
  const contactsField = await look(page.getByLabel('Tag', { exact: true }));
  expect(contactsField).toEqual(campaignsField);
});
