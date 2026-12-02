'use client';

import { useQuery } from '@tanstack/react-query';
import type { FirstSteps, Overview, OverviewRange } from '@wbm/shared';
import { api } from './api-client';

// Feature 012 (US5, contracts/overview-api.openapi.yaml): the home page's figures and setup guide.

export type { FirstSteps, Overview, OverviewRange };

export const overviewKeys = {
  all: ['overview'] as const,
  overview: (range: OverviewRange) => ['overview', range] as const,
  firstSteps: ['overview', 'first-steps'] as const,
};

/** The figures for a range, refreshed every minute while the home page is open. */
export function useOverview(range: OverviewRange) {
  return useQuery({
    queryKey: overviewKeys.overview(range),
    queryFn: () => api<Overview>(`/overview?range=${range}`),
    refetchInterval: 60_000,
    placeholderData: (previous) => previous,
  });
}

/** The setup guide's steps, for admins. */
export function useFirstSteps(enabled: boolean) {
  return useQuery({ queryKey: overviewKeys.firstSteps, queryFn: () => api<FirstSteps>('/overview/first-steps'), enabled, staleTime: 60_000 });
}

/** "86%" of `part` in `whole`, or null when there is nothing to divide. */
export function percent(part: number, whole: number): string | null {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : null;
}

/** A greeting by the member's local time of day. */
export function greeting(now = new Date()): string {
  const hour = now.getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

/** One day of the home page's trend (feature 012, T070). */
export interface TrendDay {
  day: string;
  sent: number;
  read: number;
}

/**
 * The trend's two series and their chart tokens (feature 013, DESIGN.md "Colour"): sent in lagoon, read in
 * the read-receipt blue. The two blues sit close for some colour-vision types, so Read is also dashed and the
 * legend and table carry the names: identity never rests on colour alone.
 */
export const TREND_SERIES = [
  { key: 'sent', label: 'Sent', token: '--chart-1', dashed: false },
  { key: 'read', label: 'Read', token: '--chart-2', dashed: true },
] as const;

/** One stage of the message journey on the home band (feature 013, US3). */
export interface JourneyStage {
  key: 'sent' | 'delivered' | 'read' | 'replied';
  label: string;
  value: number;
  /** Share of the messages sent, 0–1 (1 for Sent itself). */
  share: number;
}

/** Sent, delivered, read and replied, each with its share of the messages sent. */
export function journeyStages(totals: { sent: number; delivered: number; read: number; replied: number }): JourneyStage[] {
  const share = (n: number) => (totals.sent > 0 ? Math.min(1, Math.max(0, n / totals.sent)) : 0);
  return [
    { key: 'sent', label: 'Messages sent', value: totals.sent, share: totals.sent > 0 ? 1 : 0 },
    { key: 'delivered', label: 'Delivered', value: totals.delivered, share: share(totals.delivered) },
    { key: 'read', label: 'Read', value: totals.read, share: share(totals.read) },
    { key: 'replied', label: 'Replied', value: totals.replied, share: share(totals.replied) },
  ];
}

/** "12 Nov" for a day key (YYYY-MM-DD), read as that calendar day. */
export const dayLabel = (day: string) => new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/**
 * The home band's ribbon (feature 013, US3): a closed SVG path across `width`, as thick as each stage's
 * share at the stage's centre (12.5, 37.5, 62.5 and 87.5 % of the width for four stages), with smooth
 * curves between them and flat ends. An empty stage keeps a one-unit hairline, so the ribbon never breaks.
 */
export function ribbonPath(shares: readonly number[], width = 400, height = 40): string {
  const mid = height / 2;
  const half = (share: number) => Math.max(0.5, (Math.min(1, Math.max(0, share)) * height) / 2);
  const round = (n: number) => Math.round(n * 10) / 10;
  const xs = shares.map((_, i) => ((i + 0.5) / shares.length) * width);
  const top = shares.map((share, i) => [xs[i]!, mid - half(share)] as const);
  const bottom = shares.map((share, i) => [xs[i]!, mid + half(share)] as const);
  const curve = (from: readonly [number, number], to: readonly [number, number]) => {
    const cx = round((from[0] + to[0]) / 2);
    return ` C${cx} ${round(from[1])} ${cx} ${round(to[1])} ${round(to[0])} ${round(to[1])}`;
  };
  let d = `M0 ${round(top[0]![1])} L${round(top[0]![0])} ${round(top[0]![1])}`;
  for (let i = 1; i < top.length; i++) d += curve(top[i - 1]!, top[i]!);
  d += ` L${width} ${round(top.at(-1)![1])} L${width} ${round(bottom.at(-1)![1])} L${round(bottom.at(-1)![0])} ${round(bottom.at(-1)![1])}`;
  for (let i = bottom.length - 2; i >= 0; i--) d += curve(bottom[i + 1]!, bottom[i]!);
  return `${d} L0 ${round(bottom[0]![1])} Z`;
}
