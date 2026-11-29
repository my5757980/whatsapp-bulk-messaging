import { expect, test } from '@playwright/test';
import { adminOnComputer, connectMockNumber, csrfHeaders, expectNoSideScroll, signInOnPhone, syncedTemplate, uniqueNumbers } from './app-helpers';
import { collectDiagnostics } from './diagnostics';

// T050 (feature 011, quickstart US6): a broadcast from an approved template on a 360-pixel screen, with
// a saved segment, one variable from the contact name and one fixed text, the estimate and Send now;
// an audience the phone does not offer saves a draft for a computer.
test.use({ viewport: { width: 360, height: 780 } });

test('US6: a broadcast from the phone', async ({ page, browser }) => {
  test.setTimeout(300_000);
  const suffix = String(Date.now()).slice(-6);
  const diag = collectDiagnostics(page);
  await signInOnPhone(page);
  const headers = await csrfHeaders(page);
  const { wabaId, numberId } = await connectMockNumber(page, 'App broadcast', suffix);
  const template = await syncedTemplate(page, wabaId);

  // Two opted-in contacts with a tag, and a segment of that tag.
  const tag = `phone-broadcast-${suffix}`;
  const numbers = uniqueNumbers();
  for (const i of [1, 2]) {
    const res = await page.request.post('/api/contacts', {
      headers,
      data: { phone: numbers.mobile(i), name: `Broadcast ${i} ${suffix}`, consentStatus: 'OPTED_IN', consentSourceNote: 'E2E phone broadcast', tags: [tag] },
    });
    expect(res.status(), await res.text()).toBe(201);
  }
  const segmentName = `Phone segment ${suffix}`;
  const segment = await page.request.post('/api/segments', { headers, data: { name: segmentName, rules: { groups: [{ match: 'all', rules: [{ kind: 'tag', tag, has: true }] }] } } });
  expect(segment.status(), await segment.text()).toBe(201);

  // The wizard.
  await page.goto('/m/results');
  await page.getByRole('button', { name: 'New broadcast' }).click();
  await expect(page).toHaveURL(/\/m\/broadcast$/);
  const name = `Phone sale ${suffix}`;
  await page.getByLabel('Broadcast name').fill(name);
  await page.getByLabel('Send from').selectOption(numberId);
  await page.getByLabel('Approved template').selectOption(template.id);
  await expectNoSideScroll(page);
  // Exact: in development the Next.js dev tools button is also named "…Next…".
  await page.getByRole('button', { name: 'Next', exact: true }).click();

  await page.getByRole('radio', { name: 'A saved segment' }).check();
  await page.getByLabel('Segment', { exact: true }).selectOption({ label: segmentName });
  await page.getByRole('button', { name: 'Next', exact: true }).click();

  const first = page.getByTestId('phone-mapping-BODY.1');
  await first.getByLabel('Value from').selectOption('field');
  await first.getByLabel('Field').selectOption('name');
  await first.getByLabel('If empty, use').fill('there');
  const second = page.getByTestId('phone-mapping-BODY.2');
  await second.getByLabel('Value from').selectOption('static');
  await second.getByLabel('Text').fill('#SALE');
  await expectNoSideScroll(page);
  await page.getByRole('button', { name: 'Review' }).click();

  await diag.check(() => expect(page.getByTestId('phone-eligible-count')).toHaveText('2', { timeout: 20_000 }));
  await expect(page.getByTestId('phone-exclusions')).toContainText('Opted out');
  await expect(page.getByTestId('phone-estimated-cost')).toBeVisible();
  await page.getByRole('button', { name: 'Send now' }).click();
  await expect(page.getByTestId('broadcast-done')).toContainText('on its way');

  // On a computer: the campaign is labelled, and it went out.
  const computer = await adminOnComputer(browser);
  await computer.goto('/campaigns');
  const row = computer.getByRole('row').filter({ hasText: name });
  await expect(row.getByTestId('started-in-app')).toHaveText('Started in the app');
  await row.getByRole('link', { name }).click();
  await expect(computer.getByTestId('campaign-state')).toHaveText(/Running|Completed/, { timeout: 60_000 });
  await computer.context().close();

  // An audience the phone does not offer becomes a draft for a computer.
  await page.goto('/m/broadcast');
  await page.getByLabel('Broadcast name').fill(`Phone draft ${suffix}`);
  await page.getByLabel('Send from').selectOption(numberId);
  await page.getByLabel('Approved template').selectOption(template.id);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByRole('radio', { name: /Another audience/ }).check();
  await page.getByTestId('finish-on-computer').getByRole('button', { name: 'Save as a draft for a computer' }).click();
  await expect(page.getByTestId('broadcast-done')).toContainText('Saved as a draft');
});
