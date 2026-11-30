import { can, dayInZone } from '@wbm/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebhooksProcessor } from '../../src/modules/webhooks/webhooks.processor.js';
import { seedNumber, setDefaultCountry, uaePhone } from '../support/fixtures.js';
import { createTestContext, postSignedWebhook, signIn, webhook, type SignedInAgent, type TestContext } from '../support/test-context.js';

// T063 (feature 012, US5, SC-009): the home page's totals equal the detail pages' totals for the same
// local range, sections follow the role, and no full phone number appears.
describe('Overview figures', () => {
  let ctx: TestContext;
  let admin: SignedInAgent;
  let agent: SignedInAgent;
  let number: { id: string; phoneNumberId: string; wabaId: string };

  beforeAll(async () => {
    ctx = await createTestContext();
    [admin, agent] = await Promise.all([signIn(ctx, 'ADMIN'), signIn(ctx, 'AGENT')]);
    await setDefaultCountry(ctx, 'AE');
    number = await seedNumber(ctx);
    // A live chat from a customer, so the chat counts have something to count.
    await ctx.app.get(WebhooksProcessor).process(await postSignedWebhook(ctx, webhook.inbound(number.phoneNumberId, uaePhone().slice(1), 'Overview hello')));
  });
  afterAll(async () => {
    await ctx.close();
  });

  async function today(): Promise<string> {
    const settings = await ctx.prisma.settings.findUnique({ where: { id: 1 }, select: { defaultTimezone: true } });
    return dayInZone(new Date(), settings?.defaultTimezone ?? 'UTC');
  }

  it('campaign message totals equal the overview report for the same days', async () => {
    const overview = await admin.agent.get('/api/overview?range=7d');
    expect(overview.status).toBe(200);
    const report = await admin.agent.get(`/api/reports/overview?from=${overview.body.from}&to=${overview.body.to}`);
    expect(report.status).toBe(200);
    for (const key of ['sent', 'delivered', 'read', 'replied', 'failed'] as const) {
      expect(overview.body.messages.totals[key], key).toBe(report.body.totals[key]);
      expect(overview.body.campaigns.totals[key], key).toBe(report.body.totals[key]);
    }
    expect(overview.body.to).toBe(await today());
  });

  it('chat counts equal the chat list tabs, with the member\'s own visibility', async () => {
    for (const member of [admin, agent]) {
      const overview = await member.agent.get('/api/overview?range=today');
      const list = await member.agent.get('/api/inbox/conversations?view=live&limit=1');
      expect(list.status).toBe(200);
      expect(overview.body.chats).toEqual({ open: list.body.counts.ACTIVE, waiting: list.body.counts.REQUESTING, taken: list.body.counts.INTERVENED });
    }
  });

  it('payments equal the payments summary for the same days', async () => {
    const overview = await admin.agent.get('/api/overview?range=30d');
    const summary = await admin.agent.get(`/api/payments/summary?from=${overview.body.from}&to=${overview.body.to}`);
    expect(summary.status).toBe(200);
    expect(overview.body.payments).toEqual({ paidCount: summary.body.totals.paidCount, paidMinor: summary.body.totals.paidMinor, currency: summary.body.currency });
  });

  it('numbers show labels, never phone numbers', async () => {
    const overview = await admin.agent.get('/api/overview');
    const row = await ctx.prisma.whatsAppNumber.findUniqueOrThrow({ where: { id: number.id } });
    expect(overview.body.numbers.some((n: { id: string; label: string }) => n.id === row.id && n.label === row.label)).toBe(true);
    const text = JSON.stringify(overview.body);
    expect(text).not.toContain(row.displayPhoneNumber.replace(/\D/g, ''));
    const contact = await ctx.prisma.contact.findFirstOrThrow({ orderBy: { createdAt: 'desc' } });
    expect(text).not.toContain(contact.phoneE164.replace(/\D/g, ''));
  });

  it('an agent without reports or payments rights gets those sections absent, not zero', async () => {
    const overview = await agent.agent.get('/api/overview');
    expect(overview.status).toBe(200);
    if (!can('AGENT', 'reports.view')) expect(overview.body).not.toHaveProperty('messages');
    if (!can('AGENT', 'payments.view')) expect(overview.body).not.toHaveProperty('payments');
    if (!can('AGENT', 'ai.manage')) expect(overview.body).not.toHaveProperty('ai');
  });
});
