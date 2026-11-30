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

/** The trend's two series and their chart tokens (lagoon and iris: every colour-vision pair passes). */
export const TREND_SERIES = [
  { key: 'sent', label: 'Sent', token: '--chart-1' },
  { key: 'read', label: 'Read', token: '--chart-3' },
] as const;

/** "12 Nov" for a day key (YYYY-MM-DD), read as that calendar day. */
export const dayLabel = (day: string) => new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
