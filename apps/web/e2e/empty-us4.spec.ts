import { expect, test } from '@playwright/test';
import type { FirstSteps } from '@wbm/shared';
import { answerApiGet, inviteMember } from './app-helpers';
import { signInAsAdmin } from './growth-helpers';

// T075 (feature 012, US4, FR-022-FR-025): friendly empty states and the setup guide.
// - list screens with no records show a picture and their purpose, and the action only to members who may
//   take it;
// - a filter with no match says nothing was found and offers Clear filters;
// - a new company's admin sees the setup guide with links, can hide it, and it is gone when done.
// The shared e2e database has records everywhere, so the empty lists are answered in the browser.

const NO_CAMPAIGNS = { items: [], page: { page: 1, pageSize: 20, total: 0 } };

test('empty lists show a picture, their purpose and the action the member may take', async ({ page, browser }) => {
  await answerApiGet(page, '/api/campaigns', NO_CAMPAIGNS);
  await answerApiGet(page, '/api/flows', []);
  await answerApiGet(page, '/api/ai-agents', []);
  await signInAsAdmin(page);

  await page.goto('/campaigns');
  const empty = page.locator('[data-empty-state="empty"]');
  await expect(empty.locator('svg[data-illustration]')).toBeVisible();
  await expect(empty).toContainText('A campaign sends one approved template');
  await expect(empty.getByRole('link', { name: 'Create your first campaign' })).toHaveAttribute('href', '/campaigns/new');

  for (const path of ['/flows', '/ai-agents']) {
    await page.goto(path);
    await expect(empty.locator('svg[data-illustration]'), path).toBeVisible();
    await expect(empty, path).toContainText('answer customers automatically');
  }

  // An agent may not create campaigns: the same screen without the action.
  const suffix = Date.now().toString().slice(-6);
  const agent = await inviteMember(page, browser, `empty.agent.${suffix}@company.test`, `Empty Agent ${suffix}`, 'AGENT');
  await answerApiGet(agent.context(), '/api/campaigns', NO_CAMPAIGNS);
  await agent.goto('/campaigns');
  await expect(agent.locator('[data-empty-state="empty"]')).toContainText('A campaign sends one approved template');
  await expect(agent.getByRole('link', { name: 'Create your first campaign' })).toHaveCount(0);
  await agent.context().close();
});

test('a filter with no match says nothing was found and clears the filters', async ({ page }) => {
  await signInAsAdmin(page);
  await page.goto('/contacts');
  await page.getByLabel('Search', { exact: true }).fill(`zz no such contact ${Date.now()}`);
  await page.getByLabel('Search', { exact: true }).press('Enter');
  const nothing = page.locator('[data-empty-state="nothing-found"]');
  await expect(nothing).toContainText('No contacts match.');
  await nothing.getByRole('button', { name: 'Clear filters' }).click();
  await expect(nothing).toHaveCount(0);
  await expect(page.getByLabel('Search', { exact: true })).toHaveValue('');
});

test("a new company's admin gets the setup guide, can hide it, and it goes once all is done", async ({ page, browser }) => {
  const started: FirstSteps = { numberConnected: true, templateApproved: false, contactsAdded: false, campaignSent: false, teamInvited: false, chatReplied: false, done: false };
  await answerApiGet(page, '/api/overview/first-steps', started);
  await signInAsAdmin(page);
  const guide = page.getByTestId('first-steps');
  await expect(guide).toBeVisible();
  await expect(guide.getByRole('progressbar', { name: 'Setup' })).toHaveAttribute('aria-valuenow', '1');
  await expect(guide.locator('[data-step="numberConnected"]')).toHaveAttribute('data-done', 'true');
  for (const [step, href] of [
    ['templateApproved', '/templates/new'],
    ['contactsAdded', '/contacts/import'],
    ['campaignSent', '/campaigns/new'],
    ['teamInvited', '/settings/team'],
    ['chatReplied', '/inbox'],
  ] as const) {
    await expect(guide.locator(`[data-step="${step}"]`)).toHaveAttribute('href', href);
  }

  // Hidden for this member in this browser, also after a reload.
  await guide.getByRole('button', { name: 'Hide the setup guide' }).click();
  await expect(guide).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('overview-cards')).toBeVisible();
  await expect(page.getByTestId('first-steps')).toHaveCount(0);

  // Once every step is done, nobody sees it (a fresh browser, nothing hidden).
  const context = await browser.newContext();
  const fresh = await context.newPage();
  await answerApiGet(fresh, '/api/overview/first-steps', { ...started, templateApproved: true, contactsAdded: true, campaignSent: true, teamInvited: true, chatReplied: true, done: true });
  await signInAsAdmin(fresh);
  await expect(fresh.getByTestId('overview-cards')).toBeVisible();
  await expect(fresh.getByTestId('first-steps')).toHaveCount(0);
  await context.close();
});
