'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Reveal } from '@/components/motion/reveal';
import { FirstSteps } from '@/components/overview/first-steps';
import { NumbersHealth } from '@/components/overview/numbers-health';
import { OverviewCards } from '@/components/overview/overview-cards';
import { PeriodSwitch } from '@/components/overview/period-switch';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { PageSkeleton, Skeleton } from '@/components/ui/skeleton';
import { errorMessage } from '@/lib/errors';
import { greeting, useOverview, type OverviewRange } from '@/lib/overview';
import { usePermissions } from '@/lib/permissions';
import { useMe } from '@/lib/session';

// The chart library loads after the page, from its own chunk (FR-034); a box of its size holds the place.
const TrendChart = dynamic(() => import('@/components/overview/trend-chart'), { ssr: false, loading: () => <Skeleton className="h-64 w-full rounded-lg" /> });

const RANGE_WORDS: Record<OverviewRange, string> = { today: 'today', '7d': 'in the last 7 days', '30d': 'in the last 30 days' };

/**
 * The home page (feature 012, US5, pattern H): a greeting, the setup guide for admins, the key numbers
 * for the member's role, the trend of messages and the numbers' health, for today, 7 or 30 days.
 */
export default function HomePage() {
  const me = useMe();
  const { can } = usePermissions();
  const [range, setRange] = useState<OverviewRange>('7d');
  const overview = useOverview(range);
  const firstName = me.data?.name.split(' ')[0] ?? '';
  const data = overview.data;

  return (
    <div className="grid gap-6">
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
        description={`Here is how your messages, chats and sales are doing ${RANGE_WORDS[range]}.`}
        primary={<PeriodSwitch value={range} onChange={setRange} />}
      />

      {me.data && can('settings.manage') ? <FirstSteps userId={me.data.id} /> : null}

      {overview.isLoading ? (
        <PageSkeleton variant="home" label="Loading your numbers" />
      ) : overview.error || !data ? (
        <EmptyState variant="error" title="The numbers could not load" description={errorMessage(overview.error)} action={<Button onClick={() => void overview.refetch()}>Try again</Button>} />
      ) : (
        <>
          <OverviewCards overview={data} />
          <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:items-start">
            {data.messages ? (
              <Reveal>
                <section aria-labelledby="trend" className="grid gap-4 rounded-xl border bg-card p-5 shadow-soft">
                  <div>
                    <h2 id="trend" className="font-display text-h3 font-semibold">
                      Messages per day
                    </h2>
                    <p className="text-sm text-muted-foreground">Campaign messages sent, and how many were read.</p>
                  </div>
                  {range === 'today' ? (
                    <p className="rounded-lg bg-muted px-4 py-6 text-center text-sm text-muted-foreground">Choose 7 days or 30 days to see the trend.</p>
                  ) : (
                    <TrendChart days={data.messages.days.map((d) => ({ day: d.day, sent: d.sent, read: d.read }))} />
                  )}
                </section>
              </Reveal>
            ) : null}
            {data.numbers ? (
              <Reveal delay={0.06}>
                <NumbersHealth numbers={data.numbers} />
              </Reveal>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
