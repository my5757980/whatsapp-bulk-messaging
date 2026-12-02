import { expect, test, type Locator, type Page } from '@playwright/test';
import { signInAsAdmin } from './growth-helpers';

// T032 (feature 012, US1, FR-004, SC-001): record lists are cards on phones and a table that scrolls
// inside its own box on tablets, and the page never scrolls sideways. The lists come from DataTable
// (one DOM for both), so the same rows and test ids serve both layouts. The rows are the ones earlier
// specs created; a list with no rows in this run is skipped.
const LISTS = [
  { path: '/campaigns', table: 'Campaigns' },
  { path: '/contacts', table: 'Contacts' },
  { path: '/payments', table: 'Payment requests' },
  { path: '/settings/audit', table: 'Audit log' },
];

async function noSidewaysScroll(page: Page): Promise<void> {
  const { scroll, inner } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  expect(scroll, 'the page does not scroll sideways').toBeLessThanOrEqual(inner + 1);
}

async function firstRow(page: Page, name: string): Promise<Locator | null> {
  // The page is up when its heading shows, and the list has loaded when no skeleton is left; an empty list
  // shows its empty state instead of a table.
  await page.getByRole('heading', { level: 1 }).first().waitFor({ timeout: 15_000 });
  await page.waitForFunction(() => !document.querySelector('[data-skeleton], [aria-busy="true"]'), undefined, { timeout: 15_000 });
  const table = page.getByRole('table', { name });
  if ((await table.count()) === 0) return null;
  const rows = table.locator('tbody tr');
  return (await rows.count()) > 0 ? rows.first() : null;
}

test.beforeEach(async ({ page }) => {
  await signInAsAdmin(page);
});

for (const list of LISTS) {
  test(`${list.path}: cards at 390 px, a contained table at 768 px`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(list.path);
    const row = await firstRow(page, list.table);
    test.skip(row === null, `no rows on ${list.path} in this run`);

    // Phone: each row is a card with its fields stacked, inside the screen; the column headings are only for screen readers.
    expect(await row!.evaluate((el) => getComputedStyle(el).display)).toBe('grid');
    const card = await row!.boundingBox();
    expect(card!.x).toBeGreaterThanOrEqual(0);
    expect(card!.x + card!.width).toBeLessThanOrEqual(391);
    const head = await page.getByRole('table', { name: list.table }).locator('thead').boundingBox();
    expect(head === null || head.height <= 1, 'the headings are visually hidden').toBe(true);
    const key = row!.getByRole('link').first();
    if ((await key.count()) > 0) await expect(key).toBeVisible();
    else await expect(row!.locator('td').first()).toBeVisible();
    await noSidewaysScroll(page);

    // Tablet: a real table; when it is wider than the screen it scrolls inside its own box.
    await page.setViewportSize({ width: 768, height: 1024 });
    expect(await row!.evaluate((el) => getComputedStyle(el).display)).toBe('table-row');
    const box = page.getByRole('table', { name: list.table }).locator('xpath=..');
    expect(await box.evaluate((el) => getComputedStyle(el).overflowX)).toBe('auto');
    await noSidewaysScroll(page);
  });
}
