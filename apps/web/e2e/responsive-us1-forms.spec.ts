import { expect, test, type Locator, type Page } from '@playwright/test';
import { signInAsAdmin } from './growth-helpers';

// T033 (feature 012, US1, FR-006, SC-003): long forms on a phone - the new campaign wizard and the
// template designer at 390 px:
// - one column, nothing past the right edge;
// - a focused field stays on screen when the keyboard takes the lower half (a shorter viewport);
// - the main buttons stay in reach (stuck to the bottom of the screen);
// - turning a tablet keeps what was typed.

async function noSidewaysScroll(page: Page): Promise<void> {
  const { scroll, inner } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  expect(scroll, 'the page does not scroll sideways').toBeLessThanOrEqual(inner + 1);
}

/** Every given field starts at the same left edge (one column) and fits the screen. */
async function oneColumn(page: Page, fields: Locator[]): Promise<void> {
  const width = page.viewportSize()!.width;
  const lefts: number[] = [];
  for (const field of fields) {
    const box = await field.boundingBox();
    expect(box, 'the field is laid out').not.toBeNull();
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    lefts.push(Math.round(box!.x));
  }
  expect(new Set(lefts).size, `fields share one left edge (${lefts.join(', ')})`).toBe(1);
}

/** The field is inside the viewport after it is focused. */
async function staysInView(page: Page, field: Locator): Promise<void> {
  await field.focus();
  await page.waitForTimeout(250);
  const box = await field.boundingBox();
  const height = page.viewportSize()!.height;
  expect(box!.y, 'the field top is on screen').toBeGreaterThanOrEqual(-1);
  expect(box!.y + box!.height, 'the field bottom is on screen').toBeLessThanOrEqual(height + 1);
}

/** The form's main buttons sit at the bottom of the screen, whatever the scroll position. */
async function buttonsInReach(page: Page, button: Locator): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  const box = await button.boundingBox();
  const height = page.viewportSize()!.height;
  expect(box, 'the main button is laid out').not.toBeNull();
  expect(box!.y + box!.height).toBeLessThanOrEqual(height + 1);
  expect(box!.y).toBeGreaterThan(height / 2);
}

test.beforeEach(async ({ page }) => {
  await signInAsAdmin(page);
});

test('the new campaign wizard at 390 px: one column, focused fields on screen, buttons in reach', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/campaigns/new');
  const name = page.getByLabel('Campaign name');
  const number = page.getByLabel('Send from');
  const template = page.getByLabel('Approved template');
  await expect(name).toBeVisible();
  await oneColumn(page, [name, number, template]);
  await noSidewaysScroll(page);
  await expect(page.getByRole('button', { name: 'Preview the message' })).toBeVisible();
  await buttonsInReach(page, page.getByRole('button', { name: 'Save and continue' }));

  // The keyboard takes the lower half: the focused field still shows. (The template choice waits for a number.)
  await page.setViewportSize({ width: 390, height: 420 });
  await staysInView(page, number);
  await staysInView(page, name);
});

test('the template designer at 390 px: one column, the preview a tap away, submit in reach', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/templates/new');
  const name = page.getByLabel('Template name');
  const text = page.getByLabel('Message text');
  await expect(name).toBeVisible();
  await oneColumn(page, [name, page.getByLabel('Category')]);
  await noSidewaysScroll(page);
  await buttonsInReach(page, page.getByRole('button', { name: 'Submit for review' }));

  await page.setViewportSize({ width: 390, height: 420 });
  await staysInView(page, text);

  // The preview is below the form on a phone; the Preview button goes there.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('link', { name: 'Preview', exact: true }).click();
  await expect(page.getByLabel('Message preview')).toBeInViewport();
});

test('turning a tablet keeps what was typed in the wizard', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto('/campaigns/new');
  const name = page.getByLabel('Campaign name');
  await name.fill('Turned tablet');
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(name).toHaveValue('Turned tablet');
  await expect(name).toBeInViewport();
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(name).toHaveValue('Turned tablet');
  await noSidewaysScroll(page);
});
