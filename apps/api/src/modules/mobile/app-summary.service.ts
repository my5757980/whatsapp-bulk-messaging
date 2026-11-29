import { Injectable } from '@nestjs/common';
import { can, dayInZone, reportRangeBounds, type Role } from '@wbm/shared';
import { PrismaService } from '../../common/prisma/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AdsConnectionService } from '../ads/connection/ads-connection.service.js';
import { AdResultsService } from '../ads/results/ad-results.service.js';
import { CampaignsService, type StatusTotals } from '../campaigns/campaigns.service.js';
import { DELIVERED, REPLIED } from '../campaigns/replied.sql.js';
import { DripResultsService } from '../growth/drips/drip-results.service.js';

// Feature 011 (US5, research R8, contracts/app-api.openapi.yaml): one read of the quick views, built
// from the services and definitions the web pages use, so the numbers match them (SC-009).

export type SummaryRange = 'today' | '7d';
const DAY_MS = 86_400_000;
const MAX_ITEMS = 10;

export interface SummaryCounts {
  sent: number;
  delivered: number;
  read: number;
  replied: number;
  failed: number;
}

export interface AppSummaryDto {
  range: SummaryRange;
  from: string;
  to: string;
  campaigns?: {
    running: number;
    scheduled: number;
    totals: SummaryCounts;
    items: Array<{ id: string; name: string; state: string; counts: SummaryCounts; canPause: boolean }>;
  };
  drips?: { items: Array<{ id: string; name: string; status: string; active: number; finished: number; left: number; canPause: boolean }> };
  ads?: {
    spendMinor: number;
    capMinor: number | null;
    currency: string;
    chats: number;
    leads: number;
    items: Array<{ id: string; name: string; status: string; chats: number; leads: number; canPause: boolean }>;
  };
  aiAgents?: { items: Array<{ id: string; name: string; status: string; conversations: number; answered: number; handedOver: number; canPause: boolean }> };
}

/** The campaign page's counts: messages that reached each status or a later one, and replies (009). */
export function campaignCounts(totals: StatusTotals, replied: number): SummaryCounts {
  return {
    sent: totals.sent + totals.delivered + totals.read,
    delivered: totals.delivered + totals.read,
    read: totals.read,
    replied,
    failed: totals.failed,
  };
}

const ZERO: SummaryCounts = { sent: 0, delivered: 0, read: 0, replied: 0, failed: 0 };
const add = (a: SummaryCounts, b: SummaryCounts): SummaryCounts => ({
  sent: a.sent + b.sent,
  delivered: a.delivered + b.delivered,
  read: a.read + b.read,
  replied: a.replied + b.replied,
  failed: a.failed + b.failed,
});

@Injectable()
export class AppSummaryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly campaigns: CampaignsService,
    private readonly drips: DripResultsService,
    private readonly adResults: AdResultsService,
    private readonly adsConnection: AdsConnectionService,
  ) {}

  async summary(role: Role, range: SummaryRange, now = new Date()): Promise<AppSummaryDto> {
    const settings = await this.prisma.settings.findUnique({ where: { id: 1 }, select: { defaultTimezone: true } });
    const timeZone = settings?.defaultTimezone ?? 'UTC';
    // Today starts at local midnight; 7 days are the last 7 x 24 hours, as on the AI agent page.
    const today = dayInZone(now, timeZone);
    const from = range === 'today' ? reportRangeBounds(today, today, timeZone).start : new Date(now.getTime() - 7 * DAY_MS);
    const mayPause = can(role, 'campaigns.launch');
    const result: AppSummaryDto = { range, from: from.toISOString(), to: now.toISOString() };
    if (can(role, 'campaigns.view')) {
      const [campaigns, drips, ads] = await Promise.all([this.campaignSection(from, mayPause), this.dripSection(mayPause), this.adSection(range, now, mayPause)]);
      result.campaigns = campaigns;
      result.drips = drips;
      if (ads) result.ads = ads;
    }
    if (can(role, 'ai.manage')) result.aiAgents = await this.agentSection(from);
    return result;
  }

  /** Running and scheduled campaigns, and those launched in the range, newest first. */
  private async campaignSection(from: Date, mayPause: boolean): Promise<NonNullable<AppSummaryDto['campaigns']>> {
    const [running, scheduled, rows] = await Promise.all([
      this.prisma.campaign.count({ where: { state: 'RUNNING' } }),
      this.prisma.campaign.count({ where: { state: 'SCHEDULED' } }),
      this.prisma.campaign.findMany({
        where: { OR: [{ state: { in: ['RUNNING', 'PAUSED', 'SCHEDULED'] } }, { launchedAt: { gte: from } }] },
        orderBy: [{ updatedAt: 'desc' }],
        take: MAX_ITEMS,
        select: { id: true, name: true, state: true },
      }),
    ]);
    const replied = await this.replied(rows.map((r) => r.id));
    const items = await Promise.all(
      rows.map(async (c) => ({
        id: c.id,
        name: c.name,
        state: c.state,
        counts: c.state === 'SCHEDULED' ? { ...ZERO } : campaignCounts(await this.campaigns.computeTotals(c.id), replied.get(c.id) ?? 0),
        canPause: mayPause && (c.state === 'RUNNING' || c.state === 'PAUSED'),
      })),
    );
    return { running, scheduled, totals: items.reduce((sum, item) => add(sum, item.counts), { ...ZERO }), items };
  }

  /** Replied (distinct contacts) per campaign, with the 009 definition the campaign report uses. */
  private async replied(campaignIds: string[]): Promise<Map<string, number>> {
    if (campaignIds.length === 0) return new Map();
    const rows = await this.prisma.$queryRaw<Array<{ campaign_id: string; replied: number }>>`
      SELECT m.campaign_id, COUNT(DISTINCT m.contact_id) FILTER (WHERE ${DELIVERED} AND ${REPLIED})::int AS replied
        FROM messages m
       WHERE m.campaign_id IN (${Prisma.join(campaignIds.map((id) => Prisma.sql`${id}::uuid`))}) AND m.contact_id IS NOT NULL
       GROUP BY m.campaign_id`;
    return new Map(rows.map((r) => [r.campaign_id, r.replied]));
  }

  private async dripSection(mayPause: boolean): Promise<NonNullable<AppSummaryDto['drips']>> {
    const rows = await this.prisma.drip.findMany({
      where: { status: { in: ['ACTIVE', 'PAUSED'] } },
      orderBy: { updatedAt: 'desc' },
      take: MAX_ITEMS,
      select: { id: true, name: true, status: true },
    });
    const items = await Promise.all(
      rows.map(async (d) => {
        const results = await this.drips.results(d.id);
        return {
          id: d.id,
          name: d.name,
          status: d.status,
          active: results.active,
          finished: results.finished,
          left: Object.values(results.left).reduce((sum, n) => sum + n, 0),
          canPause: mayPause,
        };
      }),
    );
    return { items };
  }

  /** The month's spend against the cap, and chats and leads in the range from the ad results (007). */
  private async adSection(range: SummaryRange, now: Date, mayPause: boolean): Promise<AppSummaryDto['ads'] | undefined> {
    const connection = await this.prisma.adsConnection.findFirst();
    if (!connection) return undefined;
    const to = dayInZone(now, connection.timezone);
    const from = range === 'today' ? to : dayInZone(new Date(now.getTime() - 6 * DAY_MS), connection.timezone);
    const rows = await this.prisma.adCampaign.findMany({
      where: { deletedAt: null, status: { in: ['ACTIVE', 'PAUSED', 'IN_REVIEW'] } },
      orderBy: { updatedAt: 'desc' },
      take: MAX_ITEMS,
      select: { id: true, name: true, status: true },
    });
    const items = await Promise.all(
      rows.map(async (c) => {
        const { totals } = await this.adResults.results(c.id, { from, to }, now);
        return { id: c.id, name: c.name, status: c.status, chats: totals.chatsStarted, leads: totals.leads, canPause: mayPause && (c.status === 'ACTIVE' || c.status === 'PAUSED') };
      }),
    );
    return {
      spendMinor: await this.adsConnection.monthSpendMinor(connection, now),
      capMinor: connection.monthlyCapMinor === null ? null : Number(connection.monthlyCapMinor),
      currency: connection.currency,
      chats: items.reduce((sum, i) => sum + i.chats, 0),
      leads: items.reduce((sum, i) => sum + i.leads, 0),
      items,
    };
  }

  /** Conversations, answers and handovers, with the AI agent page's definitions (004). */
  private async agentSection(from: Date): Promise<NonNullable<AppSummaryDto['aiAgents']>> {
    const rows = await this.prisma.aiAgent.findMany({
      where: { deletedAt: null, status: { in: ['PUBLISHED', 'UNPUBLISHED'] } },
      orderBy: { updatedAt: 'desc' },
      take: MAX_ITEMS,
      select: { id: true, name: true, status: true },
    });
    const ids = rows.map((r) => r.id);
    const [started, replies, handedOver] = ids.length
      ? await Promise.all([
          this.prisma.aiConversation.groupBy({ by: ['agentId'], where: { agentId: { in: ids }, test: false, startedAt: { gte: from } }, _count: { _all: true } }),
          this.prisma.aiReply.groupBy({ by: ['agentId'], where: { agentId: { in: ids }, counted: true, test: false, createdAt: { gte: from } }, _count: { _all: true } }),
          this.prisma.aiConversation.groupBy({ by: ['agentId'], where: { agentId: { in: ids }, test: false, result: 'HANDED_OVER', endedAt: { gte: from } }, _count: { _all: true } }),
        ])
      : [[], [], []];
    const count = (groups: Array<{ agentId: string; _count: { _all: number } }>, id: string) => groups.find((g) => g.agentId === id)?._count._all ?? 0;
    return {
      items: rows.map((a) => ({
        id: a.id,
        name: a.name,
        status: a.status,
        conversations: count(started, a.id),
        answered: count(replies, a.id),
        handedOver: count(handedOver, a.id),
        canPause: true,
      })),
    };
  }
}
