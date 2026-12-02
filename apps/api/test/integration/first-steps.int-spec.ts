import { can, type FirstSteps, type Role } from '@wbm/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebhooksProcessor } from '../../src/modules/webhooks/webhooks.processor.js';
import { seedContact, seedNumber, seedTemplate, setDefaultCountry, uaePhone } from '../support/fixtures.js';
import { createTestContext, postSignedWebhook, signIn, webhook, type SignedInAgent, type TestContext } from '../support/test-context.js';

// T073 (feature 012, US4, data-model §5): the setup guide reads each first step from what exists. The
// database is shared with the other spec files, so the first case checks every step against the rows
// themselves, and the second adds each kind of row and sees its step done (unit/overview/first-steps.spec.ts
// covers each step going from not done to done on its own).
describe('First steps', () => {
  let ctx: TestContext;
  let admin: SignedInAgent;
  let manager: SignedInAgent;
  let agent: SignedInAgent;

  beforeAll(async () => {
    ctx = await createTestContext();
    [admin, manager, agent] = await Promise.all([signIn(ctx, 'ADMIN'), signIn(ctx, 'MANAGER'), signIn(ctx, 'AGENT')]);
    await setDefaultCountry(ctx, 'AE');
  });
  afterAll(async () => {
    await ctx.close();
  });

  async function steps(): Promise<FirstSteps> {
    const res = await admin.agent.get('/api/overview/first-steps');
    expect(res.status).toBe(200);
    return res.body as FirstSteps;
  }

  it('reads every step from the rows that exist', async () => {
    const p = ctx.prisma;
    const body = await steps();
    const expected = {
      numberConnected: (await p.whatsAppNumber.count({ where: { connectionStatus: 'CONNECTED' } })) > 0,
      templateApproved: (await p.template.count({ where: { status: 'APPROVED' } })) > 0,
      contactsAdded: (await p.contact.count()) > 0,
      campaignSent: (await p.campaign.count({ where: { launchedAt: { not: null } } })) + (await p.message.count({ where: { origin: 'API' } })) > 0,
      teamInvited: (await p.user.count()) > 1 || (await p.invitation.count()) > 0,
      chatReplied: (await p.chatMessage.count({ where: { kind: 'SESSION_OUT', origin: 'MEMBER' } })) > 0,
    };
    expect(body).toEqual({ ...expected, done: Object.values(expected).every(Boolean) });
  });

  it('marks each step done when its data appears, and the guide done when all are', async () => {
    const number = await seedNumber(ctx, { connectionStatus: 'CONNECTED' });
    expect((await steps()).numberConnected).toBe(true);

    const template = await seedTemplate(ctx, number.wabaId, { status: 'APPROVED' });
    expect((await steps()).templateApproved).toBe(true);

    const phone = uaePhone();
    await seedContact(ctx, phone);
    expect((await steps()).contactsAdded).toBe(true);

    // A message sent through the API counts as the first send, like a launched campaign.
    await ctx.prisma.message.create({
      data: { origin: 'API', phoneE164: phone, recipientCountry: 'AE', numberId: number.id, templateId: template.id, resolvedParams: {}, status: 'PENDING' },
    });
    expect((await steps()).campaignSent).toBe(true);

    // signIn() made three members.
    expect((await steps()).teamInvited).toBe(true);

    // A member's own reply in live chat.
    await ctx.app.get(WebhooksProcessor).process(await postSignedWebhook(ctx, webhook.inbound(number.phoneNumberId, uaePhone().slice(1), 'First steps hello')));
    const inbound = await ctx.prisma.chatMessage.findFirstOrThrow({ where: { text: 'First steps hello' }, select: { conversationId: true } });
    await ctx.prisma.chatMessage.create({
      data: { conversationId: inbound.conversationId, kind: 'SESSION_OUT', origin: 'MEMBER', contentType: 'TEXT', text: 'Happy to help', occurredAt: new Date(), sentByUserId: admin.userId },
    });

    expect(await steps()).toEqual({
      numberConnected: true,
      templateApproved: true,
      contactsAdded: true,
      campaignSent: true,
      teamInvited: true,
      chatReplied: true,
      done: true,
    });
  });

  it('only members who manage settings may read it', async () => {
    for (const [role, member] of [
      ['MANAGER', manager],
      ['AGENT', agent],
    ] as Array<[Role, SignedInAgent]>) {
      const res = await member.agent.get('/api/overview/first-steps');
      expect(res.status, role).toBe(can(role, 'settings.manage') ? 200 : 403);
    }
  });
});
