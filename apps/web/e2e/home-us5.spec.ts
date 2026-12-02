import { expect, test, type Page } from '@playwright/test';
import { can, type Overview, type Role } from '@wbm/shared';
import { inviteMember } from './app-helpers';
import { signInAsAdmin } from './growth-helpers';

// T065 (feature 012, US5, SC-009): the home page.
// - admin, manager and agent see only the sections of their role;
// - the cards show the same numbers as the campaigns, live chat and payments pages for the range;
// - at 390 px the ledger has two columns and the journey band and the chart fit (feature 013, T021);
// - the period switch changes the numbers.

const fmt = (n: number) => new Intl.NumberFormat('en-US').format(n);

async function overview(page: Page, range: string): Promise<Overview> {
  const res = await page.request.get(`/api/overview?range=${range}`);
  expect(res.status()).toBe(200);
  return (await res.json()) as Overview;
}

/** The card that opens `href`, once its number has finished counting up. */
function card(page: Page, label: string) {
  return page.getByTestId('overview-cards').getByRole('link', { name: new RegExp(`^${label}`) });
}

test('the admin home page: every section, numbers that match the detail pages, and the period switch', async ({ page }) => {
  await signInAsAdmin(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Good (morning|afternoon|evening)/);
  await expect(page.getByTestId('overview-cards')).toBeVisible();

  const week = await overview(page, '7d');
  // Live chat: the Open card equals the chat list's Open tab.
  const chats = await (await page.request.get('/api/inbox/conversations?view=live&limit=1')).json();
  await expect(card(page, 'Open chats')).toContainText(fmt(chats.counts.ACTIVE));
  expect(week.chats?.open).toBe(chats.counts.ACTIVE);
  // Campaigns: running campaigns equal the campaigns list filtered by Running.
  const running = await (await page.request.get('/api/campaigns?page=1&pageSize=1&state=RUNNING')).json();
  await expect(card(page, 'Campaigns running')).toContainText(fmt(running.page.total));
  // Payments: paid requests equal the payments summary for the same days.
  const summary = await (await page.request.get(`/api/payments/summary?from=${week.from}&to=${week.to}`)).json();
  await expect(card(page, 'Paid')).toContainText(`${fmt(summary.totals.paidCount)} payments`);
  // The messages card equals the reports page for the same days.
  const report = await (await page.request.get(`/api/reports/overview?from=${week.from}&to=${week.to}`)).json();
  await expect(card(page, 'Messages sent')).toContainText(fmt(report.totals.sent));
  await expect(page.getByRole('region', { name: 'Your numbers' })).toBeVisible();

  // The period switch: 30 days.
  const month = await overview(page, '30d');
  await page.getByRole('group', { name: 'Period' }).getByRole('button', { name: '30 days' }).click();
  await expect(page.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true');
  // The greeting line and the journey band both name the period (feature 013).
  await expect(page.getByText(/in the last 30 days/).first()).toBeVisible();
  await expect(page.getByTestId('journey-band')).toContainText('in the last 30 days');
  await expect(card(page, 'Messages sent')).toContainText(fmt(month.messages!.totals.sent));
  await expect(page.getByRole('img', { name: /Messages sent and read per day/ })).toBeVisible();
});

test('at 390 px the ledger has two columns, and the band and the chart fit the screen', async ({ page }) => {
  await signInAsAdmin(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const entries = page.getByTestId('overview-ledger').getByRole('link');
  await expect(entries.first()).toBeVisible();
  const count = await entries.count();
  const lefts = new Set<number>();
  for (let i = 0; i < count; i++) {
    const box = await entries.nth(i).boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(391);
    expect(box!.height, 'a touch target').toBeGreaterThanOrEqual(44);
    lefts.add(Math.round(box!.x));
  }
  expect(lefts.size, 'two columns of numbers').toBe(Math.min(2, count));
  for (const stage of await page.getByTestId('journey-band').getByRole('link').all()) {
    const box = await stage.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(391);
  }
  const chart = page.getByRole('img', { name: /Messages sent and read per day/ });
  await chart.scrollIntoViewIfNeeded();
  const box = await chart.boundingBox();
  expect(box!.x + box!.width).toBeLessThanOrEqual(391);
  const { scroll, inner } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
  expect(scroll).toBeLessThanOrEqual(inner + 1);
});

for (const role of ['MANAGER', 'AGENT'] as const satisfies readonly Role[]) {
  test(`a ${role.toLowerCase()} sees only the sections of the role`, async ({ page, browser }) => {
    await signInAsAdmin(page);
    const suffix = Date.now().toString().slice(-6);
    const member = await inviteMember(page, browser, `home.${role.toLowerCase()}.${suffix}@company.test`, `Home ${role} ${suffix}`, role);
    await expect(member.getByRole('heading', { level: 1 })).toHaveText(/^Good (morning|afternoon|evening), Home$/);
    const expected: Array<[string, Parameters<typeof can>[1]]> = [
      ['Messages sent', 'reports.view'],
      ['Open chats', 'inbox.view'],
      ['Campaigns running', 'campaigns.view'],
      ['Paid', 'payments.view'],
    ];
    await member.waitForFunction(() => !document.querySelector('[data-skeleton]'), undefined, { timeout: 15_000 });
    for (const [label, permission] of expected) {
      await expect(card(member, label), `${label} for ${role}`).toHaveCount(can(role, permission) ? 1 : 0);
    }
    await expect(member.getByRole('region', { name: 'Your numbers' })).toHaveCount(can(role, 'numbers.view') ? 1 : 0);
    await expect(member.getByTestId('first-steps')).toHaveCount(0);
    await member.context().close();
  });
}
