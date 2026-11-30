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
