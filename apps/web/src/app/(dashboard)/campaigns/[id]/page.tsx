'use client';

import type { MessageStatus } from '@wbm/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { CampaignControls, PausedBanner } from '@/components/campaigns/campaign-controls';
import { RetryRoundsPanel } from '@/components/campaigns/retry-rounds-panel';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { NativeSelect } from '@/components/ui/native-select';
import { PageHeader } from '@/components/ui/page-header';
import { PageSkeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/ui/status-badge';
import { toast } from '@/components/ui/toaster';
import { KeyMoment } from '@/components/ui/key-moment';
import campaignSentArt from '@/assets/art/campaign-sent.webp';
import { LiveHighlight } from '@/components/motion/live-highlight';
import { api } from '@/lib/api-client';
import { errorMessage, toastError } from '@/lib/errors';
import { ErrorMeaning } from '@/components/help/error-meaning';
import { expiredReasonLabel, formatDateTime, formatNumber, messageStatusBadge, progressPercent, skipReasonLabel, titleCase, totalRecipients } from '@/lib/format';
import { Can } from '@/lib/permissions';
import { queryKeys } from '@/lib/query';
import { formatInZone } from '@/lib/time';
import { cn } from '@/lib/utils';
import type { CampaignDetail, CampaignMessage, Paged, StatusTotals } from '@/lib/types';

const POLL_MS = 5_000;
const PAGE_SIZE = 50;

const TOTALS: Array<{ key: keyof StatusTotals | 'inQueue'; label: string; accent: string }> = [
  { key: 'inQueue', label: 'Queued', accent: 'before:bg-muted-foreground/40' },
  { key: 'sent', label: 'Sent', accent: 'before:bg-info' },
  { key: 'delivered', label: 'Delivered', accent: 'before:bg-primary' },
  { key: 'read', label: 'Read', accent: 'before:bg-success' },
  { key: 'failed', label: 'Failed', accent: 'before:bg-destructive' },
  { key: 'skipped', label: 'Skipped', accent: 'before:bg-warning' },
  { key: 'cancelled', label: 'Cancelled', accent: 'before:bg-muted-foreground/40' },
  // Feature 009: not sent or not delivered in time, or after an offer ended.
  { key: 'expired', label: 'Expired', accent: 'before:bg-coral' },
];

const FILTERS: Array<{ value: '' | MessageStatus | 'REPLIED'; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'PENDING', label: 'Queued' },
  { value: 'SENT', label: 'Sent' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'READ', label: 'Read' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'SKIPPED', label: 'Skipped' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'EXPIRED', label: 'Expired' },
  // Feature 009 (research R11): delivered recipients who wrote back within 3 days.
  { value: 'REPLIED', label: 'Replied' },
];

/** Campaign detail with live totals and recipient statuses (T111; feature 012, T036). */
export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<'' | MessageStatus | 'REPLIED'>('');
  const [page, setPage] = useState(1);

  const campaign = useQuery({
    queryKey: queryKeys.campaign(id),
    queryFn: () => api<CampaignDetail>(`/campaigns/${id}`),
    refetchInterval: (q) => (q.state.data?.state === 'RUNNING' ? POLL_MS : false),
  });
  const running = campaign.data?.state === 'RUNNING';
  const messages = useQuery({
    queryKey: queryKeys.campaignMessages(id, { status, page }),
    queryFn: () => api<Paged<CampaignMessage>>(`/campaigns/${id}/messages?page=${page}&pageSize=${PAGE_SIZE}${status === 'REPLIED' ? '&replied=true' : status ? `&status=${status}` : ''}`),
    enabled: Boolean(campaign.data && campaign.data.state !== 'DRAFT'),
    refetchInterval: running ? POLL_MS : false,
  });

  if (campaign.isLoading) return <PageSkeleton variant="detail" />;
  if (campaign.error || !campaign.data) {
    return <EmptyState variant="error" title="The campaign could not load" description={errorMessage(campaign.error)} action={<Button onClick={() => void campaign.refetch()}>Try again</Button>} />;
  }
  const c = campaign.data;
  if (c.state === 'DRAFT') {
    return (
      <div className="grid gap-5" data-pattern="D">
        <PageHeader title={c.name} />
        <EmptyState
          art="campaigns"
          title="This campaign is still a draft."
          description="Finish the steps to choose who gets it and when it goes out."
          action={
            <Button asChild>
              <Link href={`/campaigns/new?id=${c.id}&step=1`}>Continue editing</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const total = totalRecipients(c.totals);
  const percent = progressPercent(c.totals);
  const pages = Math.max(1, Math.ceil((messages.data?.page.total ?? 0) / PAGE_SIZE));
  const deleteContact = (m: CampaignMessage) =>
    api(`/contacts/${m.contactId}`, { method: 'DELETE' })
      .then(() => {
        toast.success('Contact data deleted');
        return Promise.all([
          queryClient.invalidateQueries({ queryKey: ['campaign', id] }),
          queryClient.invalidateQueries({ queryKey: queryKeys.campaign(id) }),
        ]);
      })
      .catch(toastError);

  return (
    <div className="grid gap-6" data-pattern="D">
      <PageHeader
        title={c.name}
        description={
          <>
            {c.templateName} · {c.numberLabel} · launched {formatDateTime(c.launchedAt)}
            {c.completedAt ? ` · completed ${formatDateTime(c.completedAt)}` : ''}
          </>
        }
        primary={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <Link href={`/campaigns/${c.id}/report`}>View report</Link>
            </Button>
            <CampaignControls campaign={c} />
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge domain="campaign" value={c.state} label={titleCase(c.state)} data-testid="campaign-state" />
          {c.startedInApp ? <Badge variant="outline">Started in the app</Badge> : null}
        </div>
      </PageHeader>

      <KeyMoment kind="campaign-sent" matches={(moment) => moment.id === c.id} art="campaign-sent" photo={campaignSentArt} title="Your campaign is on its way">
        {c.state === 'SCHEDULED' ? 'It goes out at the time you chose; this page follows it from there.' : 'Messages are going out now; the numbers below follow them as customers receive, read and reply.'}
      </KeyMoment>
      <PausedBanner campaign={c} />
      {c.state === 'SCHEDULED' && c.scheduledAt ? (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md border bg-muted/40 p-4 text-sm" data-testid="scheduled-banner">
          <div>
            <div className="font-medium">
              Scheduled for {formatInZone(c.scheduledAt, c.timezone)} ({c.timezone})
            </div>
            <div className="text-muted-foreground">Recipients are selected when it starts.</div>
          </div>
          <Can permission="campaigns.launch">
            <ConfirmDialog
              trigger={<Button variant="outline">Unschedule</Button>}
              title="Move this campaign back to draft?"
              description="It will not start at the scheduled time. You can edit it and schedule or send it again."
              confirmLabel="Unschedule"
              onConfirm={() =>
                api(`/campaigns/${c.id}/unschedule`, { method: 'POST' })
                  .then(() => {
                    toast.success('Campaign moved back to draft');
                    return queryClient.invalidateQueries({ queryKey: queryKeys.campaign(c.id) });
                  })
                  .catch(toastError)
              }
            />
          </Can>
        </div>
      ) : null}

      {c.state !== 'SCHEDULED' ? <RetryRoundsPanel campaignId={c.id} state={c.state} /> : null}

      <Card>
        <CardContent className="grid gap-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
            <span>
              <span className="font-display text-lg font-semibold tabular-nums">{formatNumber(total)}</span> recipients · {percent}% processed
            </span>
            {running ? (
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <span aria-hidden className="h-2 w-2 rounded-full bg-primary motion-safe:animate-pulse" />
                Updating every 5 seconds
              </span>
            ) : null}
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Processed" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-gradient-to-r from-primary to-primary-bright transition-[width] duration-500" style={{ width: `${percent}%` }} />
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
            {TOTALS.map(({ key, label, accent }) => {
              const value = key === 'inQueue' ? c.totals.pending + c.totals.queued : c.totals[key];
              return (
                <div key={key} className={cn('relative isolate overflow-hidden rounded-lg border bg-card p-3 pl-4 before:absolute before:inset-y-0 before:left-0 before:w-1', accent)}>
                  <LiveHighlight watch={value} />
                  <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                  <dd className="font-display text-xl font-semibold tabular-nums" data-testid={`total-${key}`}>
                    {formatNumber(value)}
                  </dd>
                </div>
              );
            })}
          </dl>
        </CardContent>
      </Card>

      <div className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Recipients</h2>
          <NativeSelect
            aria-label="Filter by status"
            className="w-48"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as '' | MessageStatus | 'REPLIED');
              setPage(1);
            }}
          >
            {FILTERS.map((f) => (
              <option key={f.label} value={f.value}>
                {f.label}
              </option>
            ))}
          </NativeSelect>
        </div>
        <DataTable
          caption="Recipients"
          columns={recipientColumns(deleteContact)}
          rows={messages.data?.items}
          rowKey={(m) => m.id}
          rowProps={() => ({ 'data-testid': 'recipient-row' })}
          loading={messages.isLoading}
          empty={<EmptyState variant="nothing-found" title="No recipients with this status." description="Choose another status to see who got the campaign." />}
        />
        <nav aria-label="Recipient pages" className={cn('flex items-center justify-end gap-2 text-sm', pages <= 1 && page <= 1 && 'hidden')}>
          <Button variant="outline" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page <= 1}>
            Previous
          </Button>
          <span>
            Page {page} of {pages}
          </span>
          <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={page >= pages}>
            Next
          </Button>
        </nav>
      </div>
    </div>
  );
}

/** The recipients' columns: a table from 768 px, a card per recipient on phones. */
function recipientColumns(deleteContact: (m: CampaignMessage) => Promise<unknown>): Column<CampaignMessage>[] {
  return [
    {
      id: 'recipient',
      header: 'Recipient',
      role: 'primary',
      cell: (m) => (
        <div className="min-w-0">
          <div className="font-medium">{m.contactName ?? (m.phone ? 'Unnamed contact' : 'Deleted contact')}</div>
          <div className="text-xs text-muted-foreground">{m.phone ?? '—'}</div>
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      role: 'status',
      cell: (m) => {
        const badge = messageStatusBadge(m.status);
        return <StatusBadge domain="message" value={m.status} label={badge.label} />;
      },
    },
    {
      id: 'reason',
      header: 'Reason',
      role: 'secondary',
      className: 'md:max-w-xs md:text-xs',
      cell: (m) => (
        <>
          {m.failureReason ?? (m.skipReason ? skipReasonLabel(m.skipReason) : m.expiredReason ? expiredReasonLabel(m.expiredReason) : '')}
          {m.failureCode ? <span className="text-muted-foreground"> ({m.failureCode})</span> : null}
          <ErrorMeaning meaning={m.failureHelp?.meaning} action={m.failureHelp?.action} />
        </>
      ),
    },
    { id: 'sent', header: 'Sent', cell: (m) => <span className="text-xs text-muted-foreground">{formatDateTime(m.sentAt)}</span> },
    { id: 'delivered', header: 'Delivered', cell: (m) => <span className="text-xs text-muted-foreground">{formatDateTime(m.deliveredAt)}</span> },
    { id: 'read', header: 'Read', cell: (m) => <span className="text-xs text-muted-foreground">{formatDateTime(m.readAt)}</span> },
    {
      id: 'actions',
      header: <span className="sr-only">Actions</span>,
      label: 'Actions',
      role: 'actions',
      align: 'right',
      cell: (m) =>
        m.contactId ? (
          <Can permission="contacts.delete">
            <ConfirmDialog
              trigger={
                <Button variant="ghost" size="sm" className="text-destructive">
                  Delete contact data
                </Button>
              }
              title="Delete this contact's personal data?"
              description="The contact, their consent history and uploaded details are removed. Campaign totals keep the delivery outcome without the phone number. This cannot be undone."
              confirmLabel="Delete data"
              confirmVariant="destructive"
              onConfirm={() => deleteContact(m)}
            />
          </Can>
        ) : null,
    },
  ];
}
