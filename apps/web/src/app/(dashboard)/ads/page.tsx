'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { OtherAdChats } from '@/components/ads/other-ad-chats';
import { RequirePermission } from '@/components/require-permission';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StatusBadge } from '@/components/ui/status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { AD_GOAL_LABEL, AD_STATUS_LABEL, adsKeys, money, type AdCampaignSummary, type AdsConnection } from '@/lib/ads';
import { api } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';
import { Can } from '@/lib/permissions';

/** Ads: the platform's ad campaigns with state, spend and results (feature 007 US2, FR-028). */
export default function AdsPage() {
  return (
    <RequirePermission permission="campaigns.view">
      <Ads />
    </RequirePermission>
  );
}

function Ads() {
  const connection = useQuery({ queryKey: adsKeys.connection, queryFn: () => api<{ connection: AdsConnection | null }>('/ads/connection') });
  const campaigns = useQuery({ queryKey: adsKeys.campaigns, queryFn: () => api<AdCampaignSummary[]>('/ads/campaigns'), refetchInterval: 30_000 });
  const current = connection.data?.connection;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-h1 font-semibold tracking-tight">Ads</h1>
          <p className="text-sm text-muted-foreground">Click-to-WhatsApp, lead form and website ads on Facebook, Instagram and WhatsApp Status.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/ads/audiences">Audiences</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/ads/lead-forms">Lead forms</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/ads/connect">Ad account</Link>
          </Button>
          <Can permission="campaigns.manage">
            {current ? (
              <Button asChild>
                <Link href="/ads/new">New ad</Link>
              </Button>
            ) : null}
          </Can>
        </div>
      </div>

      {connection.isSuccess && !current ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              art="ads"
              title="No ad account is connected yet"
              description="Connect your Meta ad account and Facebook page to run ads that open a chat with you."
              action={
                <Can permission="campaigns.manage">
                  <Button asChild>
                    <Link href="/ads/connect">Connect the ad account and page</Link>
                  </Button>
                </Can>
              }
            />
          </CardContent>
        </Card>
      ) : null}
      {current?.status === 'ERROR' ? (
        <p role="alert" className="rounded-md border border-destructive/50 p-3 text-sm text-destructive">
          The ads connection needs attention: new ads and changes are on hold. <Link href="/ads/connect" className="underline">Open the connection</Link>
        </p>
      ) : null}

      {campaigns.data?.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Campaign</TableHead>
              <TableHead>Goal</TableHead>
              <TableHead>State</TableHead>
              <TableHead className="text-right">Daily budget</TableHead>
              <TableHead className="text-right">Spent</TableHead>
              <TableHead className="text-right">Chats / leads</TableHead>
              <TableHead>Start</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.data.map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <Link href={`/ads/${c.id}`} className="font-medium hover:underline inline-flex min-h-11 items-center lg:min-h-0">
                    {c.name}
                  </Link>
                </TableCell>
                <TableCell>{AD_GOAL_LABEL[c.goal]}</TableCell>
                <TableCell>
                  <StatusBadge domain="adCampaign" value={c.status} label={AD_STATUS_LABEL[c.status]} />
                </TableCell>
                <TableCell className="text-right">{money(c.dailyBudgetMinor, c.currency)}</TableCell>
                <TableCell className="text-right">{money(c.spendMinor, c.currency)}</TableCell>
                <TableCell className="text-right">{c.goal === 'LEADS' ? c.leads : c.chatsStarted}</TableCell>
                <TableCell>{formatDateTime(c.startAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : campaigns.isSuccess ? (
        <EmptyState art="ads" title="No ad campaigns yet" description="Ads on Facebook and Instagram that open a chat with you, with their results counted here." />
      ) : null}

      <OtherAdChats />
    </div>
  );
}
