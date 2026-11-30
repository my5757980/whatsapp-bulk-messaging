import { expect, test } from '@playwright/test';
import {
  adminOnComputer,
  connectMockNumber,
  csrfHeaders,
  expectNoSideScroll,
  expectTapTarget,
  inviteMember,
  MEMBER_PASSWORD,
  mockInbound,
  newPhonePage,
  signInOnPhone,
} from './app-helpers';
import { collectDiagnostics } from './diagnostics';
import { solidPng } from './images';

// T024 (feature 011, quickstart US2): every daily live chat action on a 360-pixel phone screen.
test.use({ viewport: { width: 360, height: 780 } });

test('US2: live chat on a 360-pixel phone screen', async ({ page, browser }) => {
  test.setTimeout(360_000);
  const suffix = String(Date.now()).slice(-7);
  const diag = collectDiagnostics(page);

  // A colleague to transfer to, and an agent who may not see chats taken by others.
  const admin = await adminOnComputer(browser);
  const mateName = `Phone Mate ${suffix}`;
  await (await inviteMember(admin, browser, `phone.mate.${suffix}@company.test`, mateName)).context().close();
  const viewerEmail = `phone.viewer.${suffix}@company.test`;
  await (await inviteMember(admin, browser, viewerEmail, `Phone Viewer ${suffix}`)).context().close();
  await admin.context().close();

  await signInOnPhone(page);
  const headers = await csrfHeaders(page);
  const { phoneNumberId } = await connectMockNumber(page, 'App chat', suffix);
  const savedReply = await page.request.post('/api/canned-messages', { headers, data: { name: `Opening hours ${suffix}`, type: 'TEXT', text: 'We are open 9 to 6.' } });
  expect(savedReply.status()).toBe(201);

  const customer = `+97155${suffix}`;
  const name = `Phone Customer ${suffix}`;
  mockInbound(`--from ${customer} --name "${name}" --text "Is the blue one available?" --phone-number-id ${phoneNumberId}`);

  // The list: the 002 tabs, a big row, no sideways scrolling.
  await page.goto('/m/chats');
  const row = page.getByTestId('conversation-row').filter({ hasText: name });
  await diag.check(() => expect(row).toBeVisible({ timeout: 20_000 }));
  for (const tab of ['Open', 'Waiting for agent', 'Taken', 'Past chats']) await expect(page.getByRole('tab', { name: new RegExp(`^${tab}`) })).toBeVisible();
  await expectNoSideScroll(page);
  await expectTapTarget(row);
  await row.click();
  await expect(page).toHaveURL(/\/m\/chats\/[0-9a-f-]+$/);
  const chatId = page.url().split('/').pop()!;
  const timeline = page.getByTestId('timeline');
  await expect(timeline).toContainText('Is the blue one available?');
  await expectNoSideScroll(page);

  // Take the chat from its menu.
  await page.getByRole('button', { name: 'Chat actions' }).click();
  await page.getByRole('button', { name: 'Take chat' }).click();
  await expect(page.getByText(/Taken · you/)).toBeVisible();

  // Text, with thumb-sized buttons.
  const box = page.getByLabel('Reply');
  await box.fill('Yes, it is in stock.');
  await expectTapTarget(page.getByRole('button', { name: 'Send', exact: true }));
  await expectTapTarget(page.getByRole('button', { name: 'Add to the message' }));
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(timeline).toContainText('Yes, it is in stock.');

  // A saved reply with "/", then from the button.
  await box.fill('/Opening');
  await page.getByRole('option', { name: new RegExp(`Opening hours ${suffix}`) }).click();
  await expect(timeline.getByText('We are open 9 to 6.')).toHaveCount(1);
  // The send has finished when the box is empty again.
  await diag.check(() => expect(box).toHaveValue('', { timeout: 15_000 }));
  await diag.check(() => expect(page.getByRole('button', { name: 'Add to the message' })).toBeEnabled({ timeout: 15_000 }));
  await page.getByRole('button', { name: 'Add to the message' }).click();
  await page.getByRole('button', { name: 'Saved replies' }).click();
  await page.getByRole('option', { name: new RegExp(`Opening hours ${suffix}`) }).click();
  await expect(timeline.getByText('We are open 9 to 6.')).toHaveCount(2);

  // A photo from the camera, then a file from the media library.
  const sentImages = async () => {
    const res = await page.request.get(`/api/inbox/conversations/${chatId}/items`);
    const items = ((await res.json()) as { items: Array<{ contentType: string; origin: string }> }).items;
    return items.filter((item) => item.origin === 'MEMBER' && item.contentType === 'IMAGE').length;
  };
  await expect(page.getByTestId('camera-input')).toHaveAttribute('capture', 'environment');
  await page.getByTestId('camera-input').setInputFiles({ name: `photo-${suffix}.png`, mimeType: 'image/png', buffer: solidPng(64, 48) });
  await expect.poll(sentImages, { timeout: 30_000 }).toBe(1);
  await page.getByRole('button', { name: 'Add to the message' }).click();
  await page.getByRole('button', { name: 'Attach', exact: true }).click();
  await page.getByRole('list', { name: 'Media library' }).getByRole('button', { name: new RegExp(`photo-${suffix}`) }).first().click();
  await page.getByRole('button', { name: /^Send "/ }).click();
  await expect.poll(sentImages, { timeout: 30_000 }).toBe(2);

  // A note for the team.
  await page.getByRole('tab', { name: 'Note' }).click();
  await page.getByLabel('Note').fill('Prefers delivery on Friday');
  await page.getByRole('button', { name: 'Add note' }).click();
  await expect(timeline).toContainText('Prefers delivery on Friday');
  await page.getByRole('tab', { name: 'Reply' }).click();

  // The profile in a sheet.
  await page.getByRole('button', { name: 'Chat actions' }).click();
  await page.getByRole('button', { name: 'Contact profile' }).click();
  await expect(page.getByRole('dialog', { name: 'Contact' })).toContainText(name);
  await expectNoSideScroll(page);
  await page.keyboard.press('Escape');

  // A shorter visible viewport (the keyboard) keeps the composer on screen.
  await page.setViewportSize({ width: 360, height: 420 });
  await expect(page.getByLabel('Reply')).toBeInViewport();
  await page.setViewportSize({ width: 360, height: 780 });

  // Transfer to the colleague.
  await page.getByRole('button', { name: 'Chat actions' }).click();
  await page.getByRole('button', { name: 'Transfer', exact: true }).click();
  await page.getByLabel('Member').selectOption({ label: `${mateName} (agent)` });
  await page.getByRole('dialog', { name: 'Transfer this chat' }).getByRole('button', { name: 'Transfer', exact: true }).click();
  await expect(page.getByText(new RegExp(`Taken · ${mateName}`))).toBeVisible();
  // The live event can show the new owner before the transfer answer arrives; the dialog and the actions
  // sheet then close on their own (an Escape pressed earlier would only close the dialog, and the open
  // sheet would hide the header's buttons).
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Another agent may not see a chat taken by someone else.
  const viewer = await newPhonePage(browser);
  await signInOnPhone(viewer, viewerEmail, MEMBER_PASSWORD);
  await viewer.goto(`/m/chats/${chatId}`);
  await expect(viewer.getByText('This chat is not available.')).toBeVisible();
  await viewer.context().close();

  // Close it; the change reaches the server for every screen.
  await page.getByRole('button', { name: 'Chat actions' }).click();
  await page.getByRole('button', { name: 'Close chat' }).click();
  await expect
    .poll(async () => ((await (await page.request.get(`/api/inbox/conversations/${chatId}`)).json()) as { state: string }).state, { timeout: 15_000 })
    .not.toBe('INTERVENED');

  // After 24 hours only a template is offered.
  const lateName = `Late Customer ${suffix}`;
  mockInbound(`--from +97156${suffix} --name "${lateName}" --at "-25h" --text "Do you deliver on Fridays?" --phone-number-id ${phoneNumberId}`);
  await page.goto('/m/chats');
  await page.getByRole('tab', { name: /^Past chats/ }).click();
  await page.getByTestId('conversation-row').filter({ hasText: lateName }).click({ timeout: 20_000 });
  await expect(page.getByTestId('window-closed')).toBeVisible();
  await expect(page.getByLabel('Reply')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Send template' })).toBeVisible();
  await expectNoSideScroll(page);
});
