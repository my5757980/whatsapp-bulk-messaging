'use client';

import { useState } from 'react';
import { FirstSteps } from '@/components/overview/first-steps';
import { JourneyBand } from '@/components/overview/journey-band';
import { OverviewLedger } from '@/components/overview/ledger';
import { NumbersHealth } from '@/components/overview/numbers-health';
import { PeriodSwitch } from '@/components/overview/period-switch';
import { Trend } from '@/components/overview/trend';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { PageSkeleton } from '@/components/ui/skeleton';
import { errorMessage } from '@/lib/errors';
import { greeting, useFirstSteps, useOverview, type OverviewRange } from '@/lib/overview';
import { usePermissions } from '@/lib/permissions';
import { useMe } from '@/lib/session';

const RANGE_WORDS: Record<OverviewRange, string> = { today: 'today', '7d': 'in the last 7 days', '30d': 'in the last 30 days' };

/**
 * The home page (feature 012, US5, pattern H; feature 013, US3): a greeting, the setup guide for admins,
 * the journey of the period's campaign messages as the hero band, the other numbers of the member's role in
 * one ledger, the trend of messages and the numbers' health, for today, 7 or 30 days.
 */
export default function HomePage() {
  const me = useMe();
  const { can } = usePermissions();
  const [range, setRange] = useState<OverviewRange>('7d');
  const overview = useOverview(range);
  // The setup guide arrives with the numbers, so nothing below it moves when it shows (CLS).
  const guide = Boolean(me.data) && can('settings.manage');
  const steps = useFirstSteps(guide);
  const loading = overview.isLoading || !me.data || (guide && steps.isLoading);
  const firstName = me.data?.name.split(' ')[0] ?? '';
  const data = overview.data;

  // The greeting, the guide and the numbers appear together: nothing moves once they are there (CLS), and
  // the greeting is worked out in the browser, in the member's own time of day.
  if (loading) return <PageSkeleton variant="home" label="Loading your numbers" />;

  return (
    <div className="grid gap-6">
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
        description={`Here is how your messages, chats and sales are doing ${RANGE_WORDS[range]}.`}
        primary={<PeriodSwitch value={range} onChange={setRange} />}
      />

      {overview.error || !data ? (
        <EmptyState variant="error" title="The numbers could not load" description={errorMessage(overview.error)} action={<Button onClick={() => void overview.refetch()}>Try again</Button>} />
      ) : (
        <>
          {guide && me.data ? <FirstSteps userId={me.data.id} /> : null}
          <section aria-label="Key numbers" data-testid="overview-cards" className="grid gap-4">
            {data.messages ? <JourneyBand messages={data.messages} rangeWords={RANGE_WORDS[range]} /> : null}
            <OverviewLedger overview={data} withJourney={Boolean(data.messages)} />
          </section>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:items-start">
            {data.messages ? (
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
                    <Trend days={data.messages.days.map((d) => ({ day: d.day, sent: d.sent, read: d.read }))} />
                  )}
                </section>
            ) : null}
            {data.numbers ? <NumbersHealth numbers={data.numbers} /> : null}
          </div>
        </>
      )}
    </div>
  );
}
