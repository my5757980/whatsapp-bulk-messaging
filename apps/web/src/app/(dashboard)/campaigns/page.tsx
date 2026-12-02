'use client';

import type { CampaignState } from '@wbm/shared';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { NativeSelect } from '@/components/ui/native-select';
import { PageHeader } from '@/components/ui/page-header';
import { StatusBadge } from '@/components/ui/status-badge';
import { SubNav } from '@/components/ui/sub-nav';
import { api } from '@/lib/api-client';
import { errorMessage } from '@/lib/errors';
import { formatDateTime, formatNumber, titleCase, totalRecipients } from '@/lib/format';
import { Can, usePermissions } from '@/lib/permissions';
import { queryKeys } from '@/lib/query';
import type { Campaign, Paged } from '@/lib/types';

const PAGE_SIZE = 20;
const STATES: Array<'' | CampaignState> = ['', 'DRAFT', 'SCHEDULED', 'RUNNING', 'PAUSED', 'COMPLETED', 'CANCELLED'];

/** The campaign area's own pages (feature 012, T029): a strip of chips that scrolls sideways on phones. */
const CAMPAIGN_PAGES = [
  { href: '/campaigns', label: 'All campaigns', exact: true },
  { href: '/campaigns/retries', label: 'Retry rounds' },
  { href: '/campaigns/api', label: 'API campaigns' },
  { href: '/campaigns/chat-links', label: 'Chat links' },
];

/** Delivered (with read) out of everyone the campaign is for, as a thin bar under the number. */
function DeliveryBar({ campaign }: { campaign: Campaign }) {
  const total = totalRecipients(campaign.totals);
  if (total === 0) return null;
  const delivered = ((campaign.totals.delivered + campaign.totals.read) / total) * 100;
  const failed = (campaign.totals.failed / total) * 100;
  return (
    <span aria-hidden className="mt-1 flex h-1.5 w-full min-w-16 overflow-hidden rounded-full bg-muted md:ml-auto md:w-24">
      <span className="h-full bg-primary" style={{ width: `${delivered}%` }} />
      <span className="h-full bg-destructive" style={{ width: `${failed}%` }} />
    </span>
  );
}

const COLUMNS: Column<Campaign>[] = [
  {
    id: 'name',
    header: 'Name',
    role: 'primary',
    cell: (c) => (
      <div className="min-w-0">
        <Link href={c.state === 'DRAFT' ? `/campaigns/new?id=${c.id}&step=1` : `/campaigns/${c.id}`} className="font-medium hover:underline">
          {c.name}
        </Link>
        <div className="truncate text-xs text-muted-foreground">
          {c.templateName ?? 'No template'} · {c.numberLabel ?? 'No number'}
        </div>
        {c.startedInApp ? (
          <Badge variant="outline" className="mt-1" data-testid="started-in-app">
            Started in the app
          </Badge>
        ) : null}
      </div>
    ),
    className: 'md:min-w-64',
  },
  { id: 'state', header: 'State', role: 'status', cell: (c) => <StatusBadge domain="campaign" value={c.state} label={titleCase(c.state)} /> },
  { id: 'recipients', header: 'Recipients', align: 'right', cell: (c) => <span className="tabular-nums">{formatNumber(totalRecipients(c.totals))}</span> },
  {
    id: 'delivered',
    header: 'Delivered',
    align: 'right',
    cell: (c) => (
      <span className="grid justify-items-end tabular-nums">
        {formatNumber(c.totals.delivered + c.totals.read)}
        <DeliveryBar campaign={c} />
      </span>
    ),
  },
  { id: 'read', header: 'Read', align: 'right', cell: (c) => <span className="tabular-nums">{formatNumber(c.totals.read)}</span> },
  { id: 'failed', header: 'Failed', align: 'right', cell: (c) => <span className="tabular-nums">{formatNumber(c.totals.failed)}</span> },
  { id: 'createdBy', header: 'Created by', cell: (c) => c.createdByName ?? '—', className: 'max-md:hidden' },
  { id: 'created', header: 'Created', cell: (c) => <span className="whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(c.createdAt)}</span> },
];

/** Campaigns list (T113; feature 012, T036): a table from 768 px, cards on phones. */
export default function CampaignsPage() {
  const { can } = usePermissions();
  const [page, setPage] = useState(1);
  const [state, setState] = useState<'' | CampaignState>('');
  const campaigns = useQuery({
    queryKey: queryKeys.campaigns({ page, state }),
    queryFn: () => api<Paged<Campaign>>(`/campaigns?page=${page}&pageSize=${PAGE_SIZE}${state ? `&state=${state}` : ''}`),
    refetchInterval: (q) => (q.state.data?.items.some((c) => c.state === 'RUNNING') ? 10_000 : false),
  });
  const pages = Math.max(1, Math.ceil((campaigns.data?.page.total ?? 0) / PAGE_SIZE));
  const newCampaign = (
    <Button asChild>
      <Link href="/campaigns/new">
        <Plus className="h-4 w-4" aria-hidden />
        New campaign
      </Link>
    </Button>
  );

  return (
    <div className="grid gap-5" data-pattern="L">
      <PageHeader
        title="Campaigns"
        description="Broadcasts sent with approved templates to opted-in contacts."
        primary={<Can permission="campaigns.manage">{newCampaign}</Can>}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SubNav label="Campaign pages" items={CAMPAIGN_PAGES} className="flex-1 basis-72" />
          <NativeSelect
            aria-label="Filter by state"
            className="w-full sm:w-44"
            value={state}
            onChange={(e) => {
              setState(e.target.value as '' | CampaignState);
              setPage(1);
            }}
          >
            {STATES.map((s) => (
              <option key={s || 'all'} value={s}>
                {s ? titleCase(s) : 'All states'}
              </option>
            ))}
          </NativeSelect>
        </div>
      </PageHeader>
      {campaigns.error ? (
        <EmptyState variant="error" title="The campaigns could not load" description={errorMessage(campaigns.error)} action={<Button onClick={() => void campaigns.refetch()}>Try again</Button>} />
      ) : (
        <DataTable
          caption="Campaigns"
          columns={COLUMNS}
          rows={campaigns.data?.items}
          rowKey={(c) => c.id}
          loading={campaigns.isLoading}
          empty={
            state ? (
              <EmptyState
                variant="nothing-found"
                title={`No ${titleCase(state).toLowerCase()} campaigns`}
                description="Try another state, or show them all."
                onClearFilters={() => {
                  setState('');
                  setPage(1);
                }}
              />
            ) : (
              <EmptyState
                art="campaigns"
                title="No campaigns yet."
                description="A campaign sends one approved template to the contacts you choose, and shows who got it, read it and replied."
                action={
                  can('campaigns.manage') ? (
                    <Button asChild>
                      <Link href="/campaigns/new">Create your first campaign</Link>
                    </Button>
                  ) : undefined
                }
              />
            )
          }
        />
      )}
      {pages > 1 || page > 1 ? (
        <nav aria-label="Pages" className="flex items-center justify-end gap-2 text-sm">
          <Button variant="outline" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page <= 1}>
            Previous
          </Button>
          <span className="tabular-nums">
            Page {page} of {pages}
          </span>
          <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={page >= pages}>
            Next
          </Button>
        </nav>
      ) : null}
    </div>
  );
}
