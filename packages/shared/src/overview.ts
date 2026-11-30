import { z } from 'zod';
import { dayInZone, reportRangeBounds } from './reports/ranges.js';

// Feature 012 (US5, data-model §4-§5, contracts/overview-api.openapi.yaml): the home page's figures.
// Days are local days in the company's time zone: `today` is today so far, `7d` and `30d` the last 7 or
// 30 days including today. The api builds the figures; the web reads them.

export const OVERVIEW_RANGES = ['today', '7d', '30d'] as const;
export type OverviewRange = (typeof OVERVIEW_RANGES)[number];

/** GET /overview's query (the last 7 days unless asked); anything else is a 422. */
export const OverviewQuerySchema = z.object({ range: z.enum(OVERVIEW_RANGES).default('7d') }).strict();
export type OverviewQuery = z.infer<typeof OverviewQuerySchema>;

const RANGE_DAYS: Readonly<Record<OverviewRange, number>> = { today: 1, '7d': 7, '30d': 30 };
const DAY_MS = 86_400_000;

/** The local days of a range, oldest first, ending with `today` (YYYY-MM-DD). */
export function overviewDays(range: OverviewRange, today: string): string[] {
  const last = Date.parse(`${today}T00:00:00Z`);
  const count = RANGE_DAYS[range];
  return Array.from({ length: count }, (_, i) => new Date(last - (count - 1 - i) * DAY_MS).toISOString().slice(0, 10));
}

/** The range's first and last local day and the instants around them (the same bounds as the 009 reports). */
export function overviewBounds(range: OverviewRange, timeZone: string, now = new Date()): { from: string; to: string; start: Date; end: Date } {
  const to = dayInZone(now, timeZone);
  const from = overviewDays(range, to)[0]!;
  return { from, to, ...reportRangeBounds(from, to, timeZone) };
}

export interface OverviewCounts {
  sent: number;
  delivered: number;
  read: number;
  replied: number;
  failed: number;
}

export const ZERO_OVERVIEW_COUNTS: Readonly<OverviewCounts> = { sent: 0, delivered: 0, read: 0, replied: 0, failed: 0 };

/** One row per day of the range, oldest first; days without rows are zero. */
export function fillOverviewDays(days: readonly string[], rows: ReadonlyArray<OverviewCounts & { day: string }>): Array<OverviewCounts & { day: string }> {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  return days.map((day) => {
    const row = byDay.get(day);
    return { day, sent: row?.sent ?? 0, delivered: row?.delivered ?? 0, read: row?.read ?? 0, replied: row?.replied ?? 0, failed: row?.failed ?? 0 };
  });
}

export type NumberQuality = 'GREEN' | 'YELLOW' | 'RED' | 'UNKNOWN';

/** GET /overview: a section the member may not see is absent, not zero. Only number labels, never phone numbers. */
export interface Overview {
  range: OverviewRange;
  from: string;
  to: string;
  timezone: string;
  messages?: { totals: OverviewCounts; days: Array<OverviewCounts & { day: string }> };
  chats?: { open: number; waiting: number; taken: number };
  campaigns?: { running: number; scheduled: number; totals: OverviewCounts };
  drips?: { active: number; enrolled: number; finished: number };
  ads?: { active: number; chats: number; spendMinor: number | null; currency: string | null };
  ai?: { conversations: number; replies: number; handedOver: number };
  payments?: { paidCount: number; paidMinor: number; currency: string };
  numbers?: Array<{ id: string; label: string; tier: string | null; quality: NumberQuality }>;
}

/** GET /overview/first-steps: the setup guide on the home page, for admins (`settings.manage`). */
export const FIRST_STEPS = ['numberConnected', 'templateApproved', 'contactsAdded', 'campaignSent', 'teamInvited', 'chatReplied'] as const;
export type FirstStep = (typeof FIRST_STEPS)[number];
export type FirstSteps = Record<FirstStep, boolean> & { done: boolean };
