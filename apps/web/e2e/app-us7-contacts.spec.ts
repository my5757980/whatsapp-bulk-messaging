import { expect, test } from '@playwright/test';
import {
  adminOnComputer,
  connectMockNumber,
  csrfHeaders,
  fakeContactPicker,
  inviteMember,
  MEMBER_PASSWORD,
  newPhonePage,
  signInOnPhone,
  uniqueNumbers,
  vcard21,
  vcard30,
} from './app-helpers';
import { collectDiagnostics } from './diagnostics';

// T057 (feature 011, quickstart US7): contacts on the phone with Call and Chat, and phone contacts
// imported with the Contact Picker (faked: headless Chromium has none) and from contact card files.

test('US7: find a contact, call and chat; an agent sees a masked phone and no Call', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const suffix = String(Date.now()).slice(-6);
  const diag = collectDiagnostics(page);
  const admin = await adminOnComputer(browser);
  const agentEmail = `phone.contacts.${suffix}@company.test`;
  await (await inviteMember(admin, browser, agentEmail, `Contacts Agent ${suffix}`)).context().close();
  // Connected before the phone signs in: the phone keeps its number list for 10 seconds.
  const { numberId } = await connectMockNumber(admin, 'App contacts', suffix);
  await admin.context().close();

  await signInOnPhone(page);
  const headers = await csrfHeaders(page);
  const numbers = uniqueNumbers(Date.now());
  const phone = numbers.mobile(1);
  const name = `Field Contact ${suffix}`;
  const created = await page.request.post('/api/contacts', { headers, data: { phone, name, consentStatus: 'OPTED_IN', consentSourceNote: 'E2E phone contacts', tags: [`vip-${suffix}`] } });
  expect(created.status(), await created.text()).toBe(201);
  const contactId = ((await created.json()) as { id: string }).id;

  await page.goto('/m/contacts');
  const row = page.getByTestId('contact-row').filter({ hasText: name });
  await page.getByLabel('Search contacts').fill(name);
  await diag.check(() => expect(row).toBeVisible({ timeout: 15_000 }));
  await page.getByLabel('Search contacts').fill(phone.slice(-7));
  await expect(row).toBeVisible();
  await row.click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  await expect(page.getByText(`vip-${suffix}`)).toBeVisible();
  await expect(page.getByText('Opted in')).toBeVisible();
  await expect(page.getByTestId('call-contact')).toHaveAttribute('href', `tel:${phone}`);

  // Chat opens the contact's chat; with no customer message yet, only the template step.
  await page.getByRole('button', { name: 'Chat', exact: true }).click();
  const which = page.getByRole('dialog', { name: 'Which number?' });
  await Promise.race([page.waitForURL(/\/m\/chats\//), which.waitFor()]);
  if (await which.isVisible()) {
    await diag.check(() => which.getByLabel('Number').selectOption(numberId, { timeout: 15_000 }).then(() => undefined));
    await which.getByRole('button', { name: 'Open chat' }).click();
  }
  await expect(page).toHaveURL(/\/m\/chats\/[0-9a-f-]+$/);
  await expect(page.getByTestId('window-closed')).toBeVisible();

  // An agent sees the masked phone and no Call.
  const agent = await newPhonePage(browser);
  await signInOnPhone(agent, agentEmail, MEMBER_PASSWORD);
  await agent.goto(`/m/contacts/${contactId}`);
  await expect(agent.getByRole('heading', { name })).toBeVisible();
  await expect(agent.getByTestId('call-contact')).toHaveCount(0);
  await expect(agent.getByText(phone, { exact: true })).toHaveCount(0);
  await agent.context().close();
});

test('US7: phone contacts from the picker and from contact card files', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const suffix = String(Date.now()).slice(-6);
  const numbers = uniqueNumbers(Date.now() + 7);
  await fakeContactPicker(page, [
    { name: [`Picked One ${suffix}`], tel: [numbers.mobile(1)] },
    { name: [`Picked Two ${suffix}`], tel: [numbers.mobile(2), numbers.landline(3)] },
    { name: [`Picked Three ${suffix}`], tel: [numbers.mobile(3)] },
  ]);
  await signInOnPhone(page);
  const consentOf = async (q: string) => {
    const res = await page.request.get(`/api/contacts?q=${encodeURIComponent(q)}`);
    return ((await res.json()) as { items: Array<{ name: string; consentStatus: string }> }).items[0];
  };

  // The picker: each number checked first; imported without consent.
  await page.goto('/m/contacts/import');
  await page.getByRole('button', { name: 'Import from phone' }).click();
  await expect(page.getByTestId('import-preview-summary')).toHaveText('3 new · 0 already contacts · 1 skipped', { timeout: 15_000 });
  await expect(page.getByTestId('import-preview')).toContainText('Skipped: not a mobile number');
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.getByTestId('import-result')).toContainText('3 imported · 0 matched · 1 skipped');
  expect((await consentOf(`Picked One ${suffix}`))?.consentStatus).toBe('UNKNOWN');

  // Without a picker: contact card files from Android (2.1, a non-Latin name) and iCloud (3.0), with consent.
  const other = await newPhonePage(browser);
  await signInOnPhone(other);
  await other.goto('/m/contacts/import');
  await expect(other.getByRole('button', { name: 'Import from phone' })).toHaveCount(0);
  const arabic = `علي ${suffix}`;
  await other.getByTestId('vcard-input').setInputFiles({ name: 'android.vcf', mimeType: 'text/vcard', buffer: vcard21([{ name: arabic, mobile: numbers.mobile(4), landline: numbers.landline(5) }]) });
  await expect(other.getByTestId('import-preview-summary')).toHaveText('1 new · 0 already contacts · 1 skipped', { timeout: 15_000 });
  await other.getByRole('checkbox').check();
  await other.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(other.getByTestId('import-result')).toContainText('1 imported · 0 matched · 1 skipped');

  await other.getByRole('button', { name: 'Import more' }).click();
  await other.getByTestId('vcard-input').setInputFiles({
    name: 'icloud.vcf',
    mimeType: 'text/vcard',
    buffer: vcard30([
      { name: `Mei ${suffix}`, mobile: numbers.mobile(5) },
      { name: `Picked One ${suffix}`, mobile: numbers.mobile(1) },
    ]),
  });
  await expect(other.getByTestId('import-preview-summary')).toHaveText('1 new · 1 already contacts · 0 skipped', { timeout: 15_000 });
  await other.getByRole('checkbox').check();
  await other.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(other.getByTestId('import-result')).toContainText('1 imported · 1 matched · 0 skipped');
  await other.context().close();

  expect((await consentOf(arabic))?.name).toBe(arabic);
  expect((await consentOf(arabic))?.consentStatus).toBe('OPTED_IN');
  // The earlier unknown contact is opted in by the confirmed import; an opt-out would never change.
  expect((await consentOf(`Picked One ${suffix}`))?.consentStatus).toBe('OPTED_IN');
});
