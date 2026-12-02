import { Injectable } from '@nestjs/common';
import {
  can,
  fillOverviewDays,
  overviewBounds,
  overviewDays,
  type NumberQuality,
  type Overview,
  type OverviewCounts,
  type OverviewRange,
  type Permission,
  type Role,
} from '@wbm/shared';
import { PrismaService } from '../../common/prisma/prisma.service.js';
import { ConversationsService } from '../inbox/conversations/conversations.service.js';
import { PaymentsReportsService } from '../payments/reports/payments-reports.js';
import { OverviewReportService } from '../reports/overview-report.service.js';

/** The figures of the 009 report counts that the home page shows. */
function pick(counts: { sent: number; delivered: number; read: number; replied: number; failed: number }): OverviewCounts {
  return { sent: counts.sent, delivered: counts.delivered, read: counts.read, replied: counts.replied, failed: counts.failed };
}

/**
 * The home page's figures (feature 012, US5, data-model §4): one read built from the services and
 * definitions the detail pages use, so the totals match them for the same local range (SC-009). A
 * section the member may not see is left out. Number labels only, never phone numbers.
 */
@Injectable()
export class OverviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reports: OverviewReportService,
    private readonly conversations: ConversationsService,
    private readonly payments: PaymentsReportsService,
  ) {}

  async overview(member: { id: string; role: Role }, range: OverviewRange, now = new Date()): Promise<Overview> {
    const settings = await this.prisma.settings.findUnique({ where: { id: 1 }, select: { defaultTimezone: true } });
    const timeZone = settings?.defaultTimezone ?? 'UTC';
    const { from, to, start, end } = overviewBounds(range, timeZone, now);
    const may = (permission: Permission) => can(member.role, permission);
    const result: Overview = { range, from, to, timezone: timeZone };

    // Campaign messages of the range, as on the reports page (009): the messages and campaigns sections.
    if (may('reports.view') || may('campaigns.view')) {
      const report = await this.reports.report({ from, to, timeZone, start, end });
      if (may('reports.view')) {
        result.messages = { totals: pick(report.totals), days: fillOverviewDays(overviewDays(range, to), report.days.map((d) => ({ day: d.day, ...pick(d) }))) };
      }
      if (may('campaigns.view')) {
        const [running, scheduled] = await Promise.all([this.prisma.campaign.count({ where: { state: 'RUNNING' } }), this.prisma.campaign.count({ where: { state: 'SCHEDULED' } })]);
        result.campaigns = { running, scheduled, totals: pick(report.totals) };
      }
    }

    // The chat list's live counts, with the member's own visibility (002).
    if (may('inbox.view')) {
      const counts = await this.conversations.liveCounts({ id: member.id, role: member.role });
      result.chats = { open: counts.ACTIVE, waiting: counts.REQUESTING, taken: counts.INTERVENED };
    }

    if (may('campaigns.view')) {
      // Drips (005): running drips, and contacts who joined or finished in the range.
      const [active, enrolled, finished] = await Promise.all([
        this.prisma.drip.count({ where: { status: 'ACTIVE' } }),
        this.prisma.dripEnrolment.count({ where: { joinedAt: { gte: start, lt: end } } }),
        this.prisma.dripEnrolment.count({ where: { status: 'FINISHED', endedAt: { gte: start, lt: end } } }),
      ]);
      result.drips = { active, enrolled, finished };
      // Ads (007), when an ads account is connected: running ads and the chats they started in the range.
      const connection = await this.prisma.adsConnection.findFirst({ select: { currency: true } });
      if (connection) {
        const [activeAds, chats] = await Promise.all([
          this.prisma.adCampaign.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
          this.prisma.adChatStart.count({ where: { startedAt: { gte: start, lt: end } } }),
        ]);
        result.ads = { active: activeAds, chats, spendMinor: null, currency: connection.currency };
      }
    }

    // AI agents (004), with the agent page's definitions: real (not test) conversations, counted replies, handovers.
    if (may('ai.manage')) {
      const [conversations, replies, handedOver] = await Promise.all([
        this.prisma.aiConversation.count({ where: { test: false, startedAt: { gte: start, lt: end } } }),
        this.prisma.aiReply.count({ where: { test: false, counted: true, createdAt: { gte: start, lt: end } } }),
        this.prisma.aiConversation.count({ where: { test: false, result: 'HANDED_OVER', endedAt: { gte: start, lt: end } } }),
      ]);
      result.ai = { conversations, replies, handedOver };
    }

    // Payments (008): the payments page's summary for the same days.
    if (may('payments.view')) {
      const summary = await this.payments.summary({ from, to });
      result.payments = { paidCount: summary.totals.paidCount, paidMinor: summary.totals.paidMinor, currency: summary.currency };
    }

    // Numbers (001): labels, the messaging limit and the quality Meta reports.
    if (may('numbers.view')) {
      const numbers = await this.prisma.whatsAppNumber.findMany({ orderBy: { label: 'asc' }, select: { id: true, label: true, messagingLimitTier: true, qualityRating: true } });
      result.numbers = numbers.map((n) => ({ id: n.id, label: n.label, tier: n.messagingLimitTier, quality: (n.qualityRating ?? 'UNKNOWN') as NumberQuality }));
    }
    return result;
  }
}
