import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { connectNumber, signInAsAdmin } from './growth-helpers';

// T031 (feature 012, US1, FR-005, SC-001): live chat on a phone and on laptops.
// - 360 px: one pane at a time (list → chat → contact → back, also with the phone's back button), and
//   every composer action is on screen;
// - 1280, 1440 and 1600 px: the three panes fit, and the composer's buttons wrap inside the chat pane
//   (the toolbar used to push the page sideways at these widths).
const REPO_ROOT = fileURLToPath(new URL('../../../', import.meta.url));

async function noSidewaysScroll(page: Page): Promise<void> {
  const { scroll, inner } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  expect(scroll, 'the page does not scroll sideways').toBeLessThanOrEqual(inner + 1);
}

/** Every button of the reply composer, after scrolling it into view, lies inside `box` (or the viewport). */
async function composerButtonsInside(page: Page, box?: { x: number; width: number }): Promise<string[]> {
  const composer = page.locator('form').filter({ has: page.getByLabel('Reply', { exact: true }) });
  const buttons = composer.getByRole('button');
  const names: string[] = [];
  const left = box?.x ?? 0;
  const right = box ? box.x + box.width : page.viewportSize()!.width;
  for (let i = 0; i < (await buttons.count()); i++) {
    const button = buttons.nth(i);
    await button.scrollIntoViewIfNeeded();
    const rect = await button.boundingBox();
    expect(rect, 'the button is laid out').not.toBeNull();
    expect(rect!.x).toBeGreaterThanOrEqual(left - 1);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(right + 1);
    names.push(((await button.getAttribute('aria-label')) ?? (await button.innerText())).trim());
  }
  return names;
}

async function openChat(page: Page, row: Locator): Promise<void> {
  await expect(row).toBeVisible({ timeout: 15_000 });
  await row.click();
  await expect(page.getByTestId('timeline')).toContainText('Do you deliver on Friday?');
}

test.describe('US1: live chat on every screen size', () => {
  let name = '';

  test.beforeEach(async ({ page }) => {
    const suffix = String(Date.now()).slice(-8);
    await signInAsAdmin(page);
    const number = await connectNumber(page, 'Responsive chat', suffix);
    name = `Rani ${suffix.slice(-4)}`;
    // Avoid mock-meta's failure endings (0000 and 0047).
    execSync(
      `npm run mock:inbound -- --from +97155${suffix.slice(-6)}1 --name "${name}" --text "Do you deliver on Friday?" --phone-number-id ${number.phoneNumberId}`,
      { cwd: REPO_ROOT, stdio: 'ignore' },
    );
  });

  test('at 360 px one pane shows at a time, with back buttons, and every composer action is in reach', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto('/inbox');
    const list = page.getByRole('region', { name: 'Chats', exact: true });
    const conversation = page.getByRole('region', { name: 'Conversation', exact: true });
    const row = page.getByTestId('conversation-row').filter({ hasText: name });

    await expect(list).toBeVisible();
    await expect(conversation).toBeHidden();
    await openChat(page, row);
    await expect(page).toHaveURL(/pane=chat/);
    await expect(list).toBeHidden();
    await expect(conversation).toBeVisible();

    await page.getByRole('button', { name: 'Take chat' }).click();
    await expect(page.getByText('Taken · you')).toBeVisible();
    const names = await composerButtonsInside(page);
    expect(names).toEqual(expect.arrayContaining(['Attach', 'Send template', 'Send']));
    await noSidewaysScroll(page);

    // On to the contact and back again with the screen's own buttons.
    await page.getByRole('button', { name: 'Contact details' }).click();
    await expect(page).toHaveURL(/pane=profile/);
    await expect(page.getByRole('complementary', { name: 'Contact' })).toBeVisible();
    await expect(conversation).toBeHidden();
    await page.getByRole('button', { name: 'Back to chat' }).click();
    await expect(conversation).toBeVisible();
    await page.getByRole('button', { name: 'Back to chats' }).click();
    await expect(list).toBeVisible();
    await expect(conversation).toBeHidden();

    // The phone's back button walks back the same way. Taken, the chat now lists under "Taken".
    await page.getByRole('tab', { name: /^Taken/ }).click();
    await row.click();
    await expect(conversation).toBeVisible();
    await page.goBack();
    await expect(list).toBeVisible();
    await expect(conversation).toBeHidden();
    await noSidewaysScroll(page);
  });

  test('from 1280 px the three panes fit and the composer wraps inside the chat', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/inbox');
    await openChat(page, page.getByTestId('conversation-row').filter({ hasText: name }));
    await page.getByRole('button', { name: 'Take chat' }).click();
    await expect(page.getByText('Taken · you')).toBeVisible();

    for (const width of [1280, 1440, 1600]) {
      await page.setViewportSize({ width, height: 800 });
      for (const pane of ['Chats', 'Conversation', 'Contact details']) {
        await expect(page.getByRole('region', { name: pane, exact: true }), `${pane} at ${width} px`).toBeVisible();
      }
      await expect(page.getByRole('button', { name: 'Contact details' })).toBeHidden();
      await noSidewaysScroll(page);
      const chatPane = await page.getByRole('region', { name: 'Conversation', exact: true }).boundingBox();
      const names = await composerButtonsInside(page, chatPane!);
      expect(names).toEqual(expect.arrayContaining(['Attach', 'Send template', 'Send']));
    }
  });
});
