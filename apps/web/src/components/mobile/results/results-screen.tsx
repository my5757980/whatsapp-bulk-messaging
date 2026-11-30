'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import { RowsSkeleton } from '@/components/ui/skeleton';
import { api, ApiError } from '@/lib/api-client';
import { appApi, type SummaryCounts, type SummaryRange } from '@/lib/app/api';
import { useAppNavigate } from '@/lib/app/navigate';
import { OFFLINE_REASON, useOnline } from '@/lib/app/online';
import { usePermissions } from '@/lib/permissions';
import { queryKeys } from '@/lib/query';
import { cn } from '@/lib/utils';
import { ScreenHeader } from '../screen-header';

/** A pause or resume with the web's routes and words (FR-022). */
interface Toggle {
  noun: string;
  name: string;
  paused: boolean;
  pausePath: string;
  resumePath: string;
}

function money(minor: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(minor / 100);
  } catch {
    return `${(minor / 100).toFixed(2)} ${currency}`;
  }
}

function Section({ title, webPath, children }: { title: string; webPath: string; children: ReactNode }) {
  return (
    <section className="grid gap-2" aria-label={title}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-medium">{title}</h2>
        <a href={webPath} className="flex min-h-11 items-center text-sm text-primary underline">
          Full page
        </a>
      </div>
      {children}
    </section>
  );
}

function Card({ testId, children }: { testId: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 rounded-lg border p-3 text-sm" data-testid={testId}>
      {children}
    </div>
  );
}

function Numbers({ items }: { items: Array<[string, number | string]> }) {
  return (
    <dl className="grid grid-cols-3 gap-2">
      {items.map(([label, value]) => (
        <div key={label} className="rounded-md bg-muted/50 px-2 py-1">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const countItems = (c: SummaryCounts): Array<[string, number]> => [
  ['Sent', c.sent],
  ['Delivered', c.delivered],
  ['Read', c.read],
  ['Replied', c.replied],
  ['Failed', c.failed],
];

/**
 * Quick views on the phone (US5, T047): campaigns, drips, ads and AI agents for today or the last 7
 * days, with the numbers of their web pages (SC-009), and pause or resume where the role allows it.
 */
export function ResultsScreen() {
  const queryClient = useQueryClient();
  const navigate = useAppNavigate();
  const online = useOnline();
  const { can } = usePermissions();
  const [range, setRange] = useState<SummaryRange>('today');
  const summary = useQuery({ queryKey: queryKeys.appSummary(range), queryFn: () => appApi.summary(range) });
  const data = summary.data;
  const canBroadcast = can('campaigns.manage') && can('campaigns.launch');

  const toggleButton = (t: Toggle) => (
    <ConfirmDialog
      trigger={
        <Button variant="outline" className="min-h-11" disabled={!online} title={online ? undefined : OFFLINE_REASON}>
          {t.paused ? 'Resume' : 'Pause'}
        </Button>
      }
      title={t.paused ? `Resume this ${t.noun}?` : `Pause this ${t.noun}?`}
      description={t.paused ? `"${t.name}" starts again.` : `"${t.name}" stops until you resume it.`}
      confirmLabel={t.paused ? 'Resume' : 'Pause'}
      confirmVariant={t.paused ? 'default' : 'destructive'}
      onConfirm={async () => {
        try {
          await api(t.paused ? t.resumePath : t.pausePath, { method: 'POST' });
          toast.success(t.paused ? 'Resumed' : 'Paused');
        } catch (error) {
          toast.error(error instanceof ApiError ? error.message : 'That did not work; please try again');
        } finally {
          void queryClient.invalidateQueries({ queryKey: ['app-summary'] });
        }
      }}
    />
  );

  return (
    <div className="flex h-full flex-col">
      <ScreenHeader
        title="Results"
        actions={
          <button
            type="button"
            aria-label="Refresh"
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-accent"
            onClick={() => void queryClient.invalidateQueries({ queryKey: ['app-summary'] })}
          >
            <RefreshCw className={cn('h-5 w-5', summary.isFetching && 'animate-spin')} />
          </button>
        }
      />
      <div className="flex shrink-0 items-center gap-2 border-b p-3">
        <div className="flex gap-1" role="tablist" aria-label="Period">
          {(
            [
              ['today', 'Today'],
              ['7d', '7 days'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={range === value}
              onClick={() => setRange(value)}
              className={cn('min-h-11 rounded-full border px-4 text-sm', range === value ? 'border-primary bg-primary/10 font-medium' : 'text-muted-foreground')}
            >
              {label}
            </button>
          ))}
        </div>
        {canBroadcast && (
          <Button className="ml-auto min-h-11" onClick={() => navigate('/m/broadcast')} disabled={!online}>
            New broadcast
          </Button>
        )}
      </div>

      <div className="grid min-h-0 flex-1 content-start gap-6 overflow-y-auto p-3">
        {summary.isLoading && <RowsSkeleton rows={3} className="p-0" label="Loading results" />}
        {summary.isError && !data && <p className="text-sm text-muted-foreground">The results could not be loaded.</p>}

        {data?.campaigns && (
          <Section title="Campaigns" webPath="/campaigns">
            <p className="text-sm text-muted-foreground">
              {data.campaigns.running} running · {data.campaigns.scheduled} scheduled
            </p>
            {data.campaigns.items.length === 0 && <p className="text-sm text-muted-foreground">No campaigns in this period.</p>}
            {data.campaigns.items.map((c) => (
              <Card key={c.id} testId="campaign-card">
                <div className="flex items-center justify-between gap-2">
                  <a href={`/campaigns/${c.id}`} className="truncate font-medium underline-offset-2 hover:underline">
                    {c.name}
                  </a>
                  <Badge variant="secondary">{c.state.toLowerCase()}</Badge>
                </div>
                <Numbers items={countItems(c.counts)} />
                {c.canPause && toggleButton({ noun: 'campaign', name: c.name, paused: c.state === 'PAUSED', pausePath: `/campaigns/${c.id}/pause`, resumePath: `/campaigns/${c.id}/resume` })}
              </Card>
            ))}
          </Section>
        )}

        {data?.drips && (
          <Section title="Drips" webPath="/drips">
            {data.drips.items.length === 0 && <p className="text-sm text-muted-foreground">No active drips.</p>}
            {data.drips.items.map((d) => (
              <Card key={d.id} testId="drip-card">
                <div className="flex items-center justify-between gap-2">
                  <a href={`/drips/${d.id}`} className="truncate font-medium underline-offset-2 hover:underline">
                    {d.name}
                  </a>
                  <Badge variant="secondary">{d.status.toLowerCase()}</Badge>
                </div>
                <Numbers
                  items={[
                    ['In it now', d.active],
                    ['Finished', d.finished],
                    ['Left', d.left],
                  ]}
                />
                {d.canPause && toggleButton({ noun: 'drip', name: d.name, paused: d.status === 'PAUSED', pausePath: `/drips/${d.id}/pause`, resumePath: `/drips/${d.id}/activate` })}
              </Card>
            ))}
          </Section>
        )}

        {data?.ads && (
          <Section title="Ads" webPath="/ads">
            <Numbers
              items={[
                ['Spent this month', money(data.ads.spendMinor, data.ads.currency)],
                ['Monthly cap', data.ads.capMinor === null ? 'None' : money(data.ads.capMinor, data.ads.currency)],
                ['Chats', data.ads.chats],
              ]}
            />
            {data.ads.items.map((a) => (
              <Card key={a.id} testId="ad-card">
                <div className="flex items-center justify-between gap-2">
                  <a href={`/ads/${a.id}`} className="truncate font-medium underline-offset-2 hover:underline">
                    {a.name}
                  </a>
                  <Badge variant="secondary">{a.status.toLowerCase().replace('_', ' ')}</Badge>
                </div>
                <Numbers
                  items={[
                    ['Chats', a.chats],
                    ['Leads', a.leads],
                  ]}
                />
                {a.canPause && toggleButton({ noun: 'ad campaign', name: a.name, paused: a.status === 'PAUSED', pausePath: `/ads/campaigns/${a.id}/pause`, resumePath: `/ads/campaigns/${a.id}/resume` })}
              </Card>
            ))}
          </Section>
        )}

        {data?.aiAgents && (
          <Section title="AI agents" webPath="/ai-agents">
            {data.aiAgents.items.length === 0 && <p className="text-sm text-muted-foreground">No published AI agents.</p>}
            {data.aiAgents.items.map((agent) => (
              <Card key={agent.id} testId="agent-card">
                <div className="flex items-center justify-between gap-2">
                  <a href={`/ai-agents/${agent.id}`} className="truncate font-medium underline-offset-2 hover:underline">
                    {agent.name}
                  </a>
                  <Badge variant="secondary">{agent.status === 'PUBLISHED' ? 'on' : 'off'}</Badge>
                </div>
                <Numbers
                  items={[
                    ['Conversations', agent.conversations],
                    ['Answered', agent.answered],
                    ['Handed over', agent.handedOver],
                  ]}
                />
                {agent.canPause &&
                  toggleButton({ noun: 'AI agent', name: agent.name, paused: agent.status !== 'PUBLISHED', pausePath: `/ai-agents/${agent.id}/unpublish`, resumePath: `/ai-agents/${agent.id}/publish` })}
              </Card>
            ))}
          </Section>
        )}
      </div>
    </div>
  );
}
