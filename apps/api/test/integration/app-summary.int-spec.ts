import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { digits, seedContact, seedNumber, seedRunningCampaign, seedTemplate, uaePhone } from '../support/fixtures.js';
import { createTestContext, signIn, type SignedInAgent, type TestContext } from '../support/test-context.js';

// T043 (feature 011, US5, research R8): the quick views give each role its sections, with the numbers
// of the matching web routes at the same moment (SC-009).
describe('Mobile app: quick views (US5)', () => {
  let ctx: TestContext;
  let admin: SignedInAgent;
  let agent: SignedInAgent;
  let number: { id: string; wabaId: string };
  let templateId: string;

  const summary = async (who: SignedInAgent, range = 'today') => {
    const res = await who.agent.get(`/api/app/summary?range=${range}`);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    return res.body;
  };

  beforeAll(async () => {
    ctx = await createTestContext();
    [admin, agent] = await Promise.all([signIn(ctx, 'ADMIN'), signIn(ctx, 'AGENT')]);
    number = await seedNumber(ctx);
    templateId = (await seedTemplate(ctx, number.wabaId)).id;
  });
  afterAll(async () => ctx.close());

  it('gives each role the sections it may see', async () => {
    const forAdmin = await summary(admin);
    expect(forAdmin).toMatchObject({ range: 'today', campaigns: expect.any(Object), drips: expect.any(Object), aiAgents: expect.any(Object) });
    const forAgent = await summary(agent, '7d');
    expect(forAgent.range).toBe('7d');
    expect(forAgent.campaigns).toBeDefined();
    expect(forAgent.aiAgents).toBeUndefined();
    for (const item of [...forAgent.campaigns.items, ...forAgent.drips.items, ...(forAgent.ads?.items ?? [])]) expect(item.canPause).toBe(false);
    expect((await agent.agent.get('/api/app/summary?range=month')).status).toBe(422);
  });

  it('shows the campaign page numbers for a running campaign', async () => {
    const contacts = await Promise.all([1, 2, 3, 4, 5].map(() => seedContact(ctx, uaePhone())));
    const campaign = await seedRunningCampaign(ctx, { numberId: number.id, templateId, createdById: admin.userId, contacts });
    const statuses = ['SENT', 'DELIVERED', 'READ', 'FAILED'] as const;
    for (const [i, status] of statuses.entries()) {
      await ctx.prisma.message.updateMany({ where: { campaignId: campaign.id, contactId: contacts[i]!.id }, data: { status, ...(status === 'DELIVERED' || status === 'READ' ? { deliveredAt: new Date() } : {}) } });
    }
    const body = await summary(admin);
    const item = body.campaigns.items.find((i: { id: string }) => i.id === campaign.id);
    expect(item).toBeDefined();
    const web = (await admin.agent.get(`/api/campaigns/${campaign.id}`)).body;
    const report = (await admin.agent.get(`/api/campaigns/${campaign.id}/report`)).body;
    expect(item.counts).toEqual({
      sent: web.totals.sent + web.totals.delivered + web.totals.read,
      delivered: web.totals.delivered + web.totals.read,
      read: web.totals.read,
      replied: report.replied,
      failed: web.totals.failed,
    });
    expect(item.counts).toMatchObject({ sent: 3, delivered: 2, read: 1, failed: 1 });
    expect(item.canPause).toBe(true);
    expect(body.campaigns.running).toBeGreaterThanOrEqual(1);
    expect(body.campaigns.items.length).toBeLessThanOrEqual(10);
  });

  it('shows the drip page counts and the AI agent page counts', async () => {
    const drip = await ctx.prisma.drip.create({ data: { name: `Summary drip ${digits(6)}`, numberId: number.id, status: 'ACTIVE' } });
    const agentRow = await ctx.prisma.aiAgent.create({ data: { name: `Summary agent ${digits(6)}`, status: 'PUBLISHED' } });
    const body = await summary(admin, '7d');

    const dripItem = body.drips.items.find((d: { id: string }) => d.id === drip.id);
    const dripWeb = (await admin.agent.get(`/api/drips/${drip.id}/results`)).body;
    expect(dripItem).toMatchObject({
      active: dripWeb.active,
      finished: dripWeb.finished,
      left: Object.values(dripWeb.left as Record<string, number>).reduce((sum, n) => sum + n, 0),
      canPause: true,
    });

    const agentItem = body.aiAgents.items.find((a: { id: string }) => a.id === agentRow.id);
    const agentsWeb = (await admin.agent.get('/api/ai-agents')).body as Array<{ id: string; last7Days: { replies: number; handedOver: number } }>;
    const web = agentsWeb.find((a) => a.id === agentRow.id)!;
    expect(agentItem).toMatchObject({ answered: web.last7Days.replies, handedOver: web.last7Days.handedOver, conversations: 0, canPause: true });
  });
});
