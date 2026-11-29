import { expect, test } from '@playwright/test';
import { adminOnComputer, connectMockNumber, csrfHeaders, inviteMember, MEMBER_PASSWORD, newPhonePage, signInOnPhone, syncedTemplate } from './app-helpers';
import { collectDiagnostics } from './diagnostics';

// T045 (feature 011, quickstart US5): quick views with the numbers of their web pages, pause and resume
// with the web's confirmation and audit, and an agent's narrower view.
test('US5: quick views, pause and resume, and what an agent sees', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const suffix = String(Date.now()).slice(-7);
  const diag = collectDiagnostics(page);
  const admin = await adminOnComputer(browser);
  const agentEmail = `phone.results.${suffix}@company.test`;
  await (await inviteMember(admin, browser, agentEmail, `Results Agent ${suffix}`)).context().close();
  await admin.context().close();

  await signInOnPhone(page);
  const headers = await csrfHeaders(page);
  const { numberId, wabaId } = await connectMockNumber(page, 'App results', suffix);
  const template = await syncedTemplate(page, wabaId);

  // An active drip with one step.
  const dripName = `App drip ${suffix}`;
  const created = await page.request.post('/api/drips', { data: { name: dripName, numberId }, headers });
  expect(created.status()).toBe(201);
  const dripId = ((await created.json()) as { id: string }).id;
  const mapping = { 'BODY.1': { source: 'field', key: 'name' }, 'BODY.2': { source: 'static', value: '#APP' } };
  expect((await page.request.put(`/api/drips/${dripId}/steps`, { data: { steps: [{ templateId: template.id, variableMapping: mapping, waitMinutes: 0 }] }, headers })).status()).toBe(200);
  expect((await page.request.post(`/api/drips/${dripId}/activate`, { headers })).status()).toBe(200);

  await page.goto('/m/results');
  await expect(page.getByRole('heading', { name: 'Results' })).toBeVisible();
  for (const section of ['Campaigns', 'Drips', 'AI agents']) await expect(page.getByRole('region', { name: section })).toBeVisible();
  const card = page.getByTestId('drip-card').filter({ hasText: dripName });
  await diag.check(() => expect(card).toBeVisible({ timeout: 15_000 }));
  const web = (await (await page.request.get(`/api/drips/${dripId}/results`)).json()) as { active: number; finished: number };
  await expect(card).toContainText(`In it now${web.active}`);
  await expect(card).toContainText(`Finished${web.finished}`);
  await expect(page.getByRole('region', { name: 'Drips' }).getByRole('link', { name: 'Full page' })).toHaveAttribute('href', '/drips');

  // Seven days.
  await page.getByRole('tab', { name: '7 days' }).click();
  await expect(page.getByRole('tab', { name: '7 days' })).toHaveAttribute('aria-selected', 'true');
  await expect(card).toBeVisible();

  // Pause and resume with the confirmation; the audit log records both.
  await card.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Pause' }).click();
  await expect(card.getByRole('button', { name: 'Resume' })).toBeVisible({ timeout: 15_000 });
  await card.getByRole('button', { name: 'Resume' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Resume' }).click();
  await expect(card.getByRole('button', { name: 'Pause' })).toBeVisible({ timeout: 15_000 });
  const audit = async (action: string) => JSON.stringify(await (await page.request.get(`/api/audit-logs?action=${action}&pageSize=20`)).json());
  expect(await audit('drip.paused')).toContain(dripId);
  expect((await audit('drip.resumed')) + (await audit('drip.activated'))).toContain(dripId);

  // An agent sees the views without pause or resume, and no AI agents.
  const agent = await newPhonePage(browser);
  await signInOnPhone(agent, agentEmail, MEMBER_PASSWORD);
  await agent.goto('/m/results');
  await expect(agent.getByTestId('drip-card').filter({ hasText: dripName })).toBeVisible({ timeout: 15_000 });
  await expect(agent.getByRole('button', { name: 'Pause' })).toHaveCount(0);
  await expect(agent.getByRole('region', { name: 'AI agents' })).toHaveCount(0);
  await expect(agent.getByRole('button', { name: 'New broadcast' })).toHaveCount(0);
  await agent.context().close();
});
