import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebhooksProcessor } from '../../src/modules/webhooks/webhooks.processor.js';
import { seedNumber, seedTemplate, setDefaultCountry, uaePhone } from '../support/fixtures.js';
import { createTestContext, postSignedWebhook, signIn, webhook, type SignedInAgent, type TestContext } from '../support/test-context.js';

// T036 (feature 011, US4, research R4): a live chat send repeated with the same clientId - after a
// dropped connection, or two at once - answers the item already made and sends nothing (FR-019).
describe('Mobile app: client ids on live chat sends (US4)', () => {
  let ctx: TestContext;
  let number: { id: string; phoneNumberId: string; wabaId: string };
  let admin: SignedInAgent;

  const inbound = async (phone: string, text: string): Promise<string> => {
    await ctx.app.get(WebhooksProcessor).process(await postSignedWebhook(ctx, webhook.inbound(number.phoneNumberId, phone.slice(1), text)));
    return (await ctx.prisma.conversation.findFirstOrThrow({ where: { contact: { phoneE164: phone } } })).id;
  };
  const sendText = (chatId: string, body: Record<string, unknown>) =>
    admin.agent.post(`/api/inbox/conversations/${chatId}/messages`).set('X-CSRF-Token', admin.csrf).send({ type: 'text', text: 'Hello once', ...body });
  const memberItems = (chatId: string) => ctx.prisma.chatMessage.count({ where: { conversationId: chatId, origin: 'MEMBER', kind: { in: ['SESSION_OUT', 'MESSAGE_REF'] } } });

  beforeAll(async () => {
    ctx = await createTestContext();
    await setDefaultCountry(ctx, 'AE');
    number = await seedNumber(ctx);
    admin = await signIn(ctx, 'ADMIN');
  });
  afterAll(async () => ctx.close());

  it('answers a repeated text send with the same item and sends it once', async () => {
    const chatId = await inbound(uaePhone(), 'Hi there');
    const clientId = randomUUID();
    const first = await sendText(chatId, { clientId });
    expect(first.status, JSON.stringify(first.body)).toBe(202);
    const again = await sendText(chatId, { clientId });
    expect(again.status).toBe(202);
    expect(again.body.id).toBe(first.body.id);
    expect(await memberItems(chatId)).toBe(1);

    // Two at once: the unique index lets one in, and both answer the same item.
    const raced = randomUUID();
    const [a, b] = await Promise.all([sendText(chatId, { clientId: raced, text: 'Racing' }), sendText(chatId, { clientId: raced, text: 'Racing' })]);
    expect([a.status, b.status]).toEqual([202, 202]);
    expect(a.body.id).toBe(b.body.id);
    expect(await memberItems(chatId)).toBe(2);
  });

  it('lets another chat use the same id, keeps sends without one as before, and refuses a bad id', async () => {
    const one = await inbound(uaePhone(), 'First chat');
    const two = await inbound(uaePhone(), 'Second chat');
    const shared = randomUUID();
    expect((await sendText(one, { clientId: shared })).status).toBe(202);
    expect((await sendText(two, { clientId: shared })).status).toBe(202);
    expect(await memberItems(two)).toBe(1);

    expect((await sendText(one, {})).status).toBe(202);
    expect((await sendText(one, {})).status).toBe(202);
    expect(await memberItems(one)).toBe(3);

    const bad = await sendText(one, { clientId: 'not-a-uuid' });
    expect(bad.status).toBe(422);
  });

  it('answers a repeated template send with the same item', async () => {
    const template = await seedTemplate(ctx, number.wabaId);
    const chatId = await inbound(uaePhone(), 'Template please');
    const clientId = randomUUID();
    const send = () =>
      admin.agent.post(`/api/inbox/conversations/${chatId}/template`).set('X-CSRF-Token', admin.csrf).send({ templateId: template.id, params: { 'BODY.1': 'Sara' }, clientId });
    const first = await send();
    expect(first.status, JSON.stringify(first.body)).toBe(202);
    const again = await send();
    expect(again.body.id).toBe(first.body.id);
    expect(await ctx.prisma.message.count({ where: { origin: 'INBOX', templateId: template.id } })).toBe(1);
  });
});
