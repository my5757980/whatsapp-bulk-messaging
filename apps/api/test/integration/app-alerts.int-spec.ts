import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { maskPhone } from '../../src/common/phone/phone.js';
import { QueueRegistry } from '../../src/common/queue/queue.module.js';
import { INBOX_QUEUE, type InboxNotifyJobData } from '../../src/modules/inbox/inbox-queue.js';
import { InboxNotifyProcessor } from '../../src/modules/inbox/notifications/inbox-notify.processor.js';
import { PUSH_SENDER, type PushSender, type PushTarget } from '../../src/modules/inbox/notifications/push-sender.js';
import { WebhooksProcessor } from '../../src/modules/webhooks/webhooks.processor.js';
import { seedNumber, setDefaultCountry, uaePhone } from '../support/fixtures.js';
import { createTestContext, postSignedWebhook, signIn, webhook, type SignedInAgent, type TestContext } from '../support/test-context.js';

// T030 (feature 011, US3, research R5): alert kinds, each member's switches, hidden text and the target
// path per device kind, on top of the 002 alerts. The web-push transport is replaced by a fake.
describe('Mobile app: alert kinds and preferences (US3)', () => {
  let ctx: TestContext;
  let number: { id: string; phoneNumberId: string; wabaId: string };
  let admin: SignedInAgent;
  let manager: SignedInAgent;
  let agent: SignedInAgent;
  const pushed: Array<{ endpoint: string; payload: { title: string; body: string; url: string; tag: string; kind: string } }> = [];
  const fakeSender: PushSender = {
    enabled: true,
    send: async (target: PushTarget, payload: string) => {
      pushed.push({ endpoint: target.endpoint, payload: JSON.parse(payload) });
    },
  };
  const KEYS = { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' };
  const endpoint = (who: string) => `https://push.example.test/app/${who}/${randomUUID()}`;
  const register = (member: SignedInAgent, url: string, extra: Record<string, unknown> = {}) =>
    member.agent.post('/api/me/push-devices').set('X-CSRF-Token', member.csrf).send({ endpoint: url, keys: KEYS, ...extra });
  const savePrefs = (member: SignedInAgent, body: Record<string, unknown>) => member.agent.put('/api/me/notification-preferences').set('X-CSRF-Token', member.csrf).send(body);
  const inbound = async (phone: string, text: string): Promise<string> => {
    await ctx.app.get(WebhooksProcessor).process(await postSignedWebhook(ctx, webhook.inbound(number.phoneNumberId, phone.slice(1), text)));
    return (await ctx.prisma.conversation.findFirstOrThrow({ where: { contact: { phoneE164: phone } } })).id;
  };
  /** Runs the queued alerts for a chat, as the worker would. */
  const drain = async (conversationId: string): Promise<Array<InboxNotifyJobData>> => {
    const queue = ctx.app.get(QueueRegistry).get(INBOX_QUEUE);
    const jobs = (await queue.getJobs(['waiting', 'prioritized', 'delayed'])).filter((j) => j.name === 'notify' && j.data.conversationId === conversationId);
    jobs.sort((a, b) => a.timestamp - b.timestamp);
    for (const job of jobs) {
      await ctx.app.get(InboxNotifyProcessor).process(job.data as InboxNotifyJobData);
      await job.remove();
    }
    return jobs.map((j) => j.data as InboxNotifyJobData);
  };
  const to = (url: string) => pushed.filter((p) => p.endpoint === url);

  beforeAll(async () => {
    ctx = await createTestContext([[PUSH_SENDER, fakeSender]]);
    await setDefaultCountry(ctx, 'AE');
    number = await seedNumber(ctx);
    [admin, manager, agent] = await Promise.all([signIn(ctx, 'ADMIN'), signIn(ctx, 'MANAGER'), signIn(ctx, 'AGENT')]);
  });

  beforeEach(() => {
    pushed.length = 0;
  });

  afterEach(async () => {
    await ctx.prisma.pushDevice.deleteMany({ where: { endpoint: { startsWith: 'https://push.example.test/app/' } } });
    await ctx.prisma.notificationPreference.deleteMany({ where: { userId: { in: [admin.userId, manager.userId, agent.userId] } } });
  });

  afterAll(async () => ctx.close());

  it('answers every preference with defaults and saves any subset', async () => {
    const defaults = await agent.agent.get('/api/me/notification-preferences');
    expect(defaults.body).toEqual({
      soundEnabled: true,
      alertNewChat: true,
      alertMyChatMessage: true,
      alertOtherChatMessage: true,
      alertWaiting: true,
      alertAssigned: true,
      alertMention: true,
      hideMessageText: false,
    });
    const saved = await savePrefs(agent, { alertOtherChatMessage: false, hideMessageText: true });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    expect(saved.body).toMatchObject({ soundEnabled: true, alertOtherChatMessage: false, hideMessageText: true, alertNewChat: true });
    expect((await savePrefs(agent, { soundEnabled: false })).body).toMatchObject({ soundEnabled: false, alertOtherChatMessage: false });
    expect((await savePrefs(agent, {})).status).toBe(422);
    expect((await savePrefs(agent, { alertEverything: true })).status).toBe(422);
    expect((await savePrefs(agent, { alertWaiting: 'yes' })).status).toBe(422);
  });

  it('registers devices as the app or a browser, and the same endpoint from the app becomes APP', async () => {
    const url = endpoint('kinds');
    const browser = await register(agent, url, { platform: 'android' });
    expect(browser.status, JSON.stringify(browser.body)).toBe(201);
    expect(browser.body).toMatchObject({ kind: 'BROWSER', platform: 'android' });
    const app = await register(agent, url, { kind: 'APP', platform: 'android' });
    expect(app.body).toMatchObject({ id: browser.body.id, kind: 'APP', platform: 'android' });
    expect((await agent.agent.get('/api/me/push-devices')).body).toEqual([expect.objectContaining({ id: browser.body.id, kind: 'APP' })]);
    expect((await register(agent, endpoint('bad'), { kind: 'WATCH' })).status).toBe(422);
    expect((await register(agent, endpoint('bad'), { platform: 'symbian' })).status).toBe(422);
  });

  it('sends new_chat first, then my_chat_message to the owner and other_chat_message to the others', async () => {
    const adminUrl = endpoint('admin');
    const agentUrl = endpoint('agent');
    await register(admin, adminUrl);
    await register(agent, agentUrl, { kind: 'APP', platform: 'ios' });
    const phone = uaePhone();

    const id = await inbound(phone, 'Hello, is anyone there?');
    const [first] = await drain(id);
    expect(first).toMatchObject({ kind: 'message', newChat: true });
    expect(to(adminUrl)[0]?.payload).toMatchObject({ kind: 'new_chat', title: phone, url: `/inbox?c=${id}` });
    expect(to(agentUrl)[0]?.payload).toMatchObject({ kind: 'new_chat', title: maskPhone(phone), url: `/m/chats/${id}`, tag: `chat-${id}` });

    // The agent takes the chat: later messages are theirs, and "other" for the admin.
    const take = await agent.agent.post(`/api/inbox/conversations/${id}/intervene`).set('X-CSRF-Token', agent.csrf);
    expect(take.status, JSON.stringify(take.body)).toBe(200);
    pushed.length = 0;
    await inbound(phone, 'I want the blue sofa');
    const [second] = await drain(id);
    expect(second).toMatchObject({ kind: 'message', newChat: false });
    expect(to(agentUrl).map((p) => p.payload.kind)).toEqual(['my_chat_message']);
    expect(to(adminUrl).map((p) => p.payload.kind)).toEqual(['other_chat_message']);
    expect(to(agentUrl)[0]?.payload.body).toBe('I want the blue sofa');
  });

  it('stops only the kinds a member turned off, on every device, and hides text when asked', async () => {
    const managerPhone = endpoint('manager-phone');
    const managerLaptop = endpoint('manager-laptop');
    await register(manager, managerPhone, { kind: 'APP', platform: 'android' });
    await register(manager, managerLaptop, { platform: 'desktop' });
    expect((await savePrefs(manager, { alertNewChat: false })).status).toBe(200);
    const phone = uaePhone();
    const id = await inbound(phone, 'First message');
    await drain(id);
    expect(to(managerPhone)).toHaveLength(0);
    expect(to(managerLaptop)).toHaveLength(0);

    await savePrefs(manager, { hideMessageText: true });
    await inbound(phone, 'My card number is in this message');
    await drain(id);
    expect(to(managerPhone).map((p) => p.payload)).toEqual([expect.objectContaining({ kind: 'other_chat_message', body: 'New message', url: `/m/chats/${id}` })]);
    expect(to(managerLaptop).map((p) => p.payload)).toEqual([expect.objectContaining({ kind: 'other_chat_message', body: 'New message', url: `/inbox?c=${id}` })]);
    expect(JSON.stringify(pushed)).not.toContain('card number');

    pushed.length = 0;
    await savePrefs(manager, { alertOtherChatMessage: false });
    await inbound(phone, 'Third message');
    await drain(id);
    expect(to(managerPhone)).toHaveLength(0);
  });

  it('maps waiting, transfers and mentions to their kinds and switches', async () => {
    const adminUrl = endpoint('admin-events');
    const agentUrl = endpoint('agent-events');
    await register(admin, adminUrl);
    await register(agent, agentUrl, { kind: 'APP' });
    const settings = (await admin.agent.get('/api/live-chat/settings')).body as Record<string, unknown>;
    const saved = await admin.agent
      .put('/api/live-chat/settings')
      .set('X-CSRF-Token', admin.csrf)
      .send({ ...settings, humanKeywords: ['talk to a person'], welcomeEnabled: false, welcomeContent: null, offHoursEnabled: false, offHoursContent: null });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    try {
      await savePrefs(admin, { alertWaiting: false });
      const phone = uaePhone();
      const id = await inbound(phone, 'Talk to a person');
      expect((await drain(id)).map((j) => j.kind)).toEqual(['requesting']);
      expect(to(adminUrl)).toHaveLength(0);
      expect(to(agentUrl).map((p) => p.payload)).toEqual([expect.objectContaining({ kind: 'waiting', title: 'Waiting for an agent' })]);

      pushed.length = 0;
      expect((await admin.agent.post(`/api/inbox/conversations/${id}/intervene`).set('X-CSRF-Token', admin.csrf)).status).toBe(200);
      const transfer = await admin.agent.post(`/api/inbox/conversations/${id}/transfer`).set('X-CSRF-Token', admin.csrf).send({ userId: agent.userId });
      expect(transfer.status, JSON.stringify(transfer.body)).toBe(200);
      await drain(id);
      expect(to(agentUrl).map((p) => p.payload)).toEqual([expect.objectContaining({ kind: 'assigned', title: 'Chat transferred to you', url: `/m/chats/${id}` })]);

      pushed.length = 0;
      const note = await agent.agent
        .post(`/api/inbox/conversations/${id}/notes`)
        .set('X-CSRF-Token', agent.csrf)
        .send({ text: 'Can you check the stock?', mentions: [admin.userId] });
      expect(note.status, JSON.stringify(note.body)).toBeLessThan(300);
      await drain(id);
      expect(to(adminUrl).map((p) => p.payload)).toEqual([expect.objectContaining({ kind: 'mention' })]);
      await savePrefs(admin, { alertMention: false });
      pushed.length = 0;
      await agent.agent.post(`/api/inbox/conversations/${id}/notes`).set('X-CSRF-Token', agent.csrf).send({ text: 'Again', mentions: [admin.userId] });
      await drain(id);
      expect(to(adminUrl)).toHaveLength(0);
    } finally {
      await admin.agent.put('/api/live-chat/settings').set('X-CSRF-Token', admin.csrf).send(settings);
    }
  });
});
