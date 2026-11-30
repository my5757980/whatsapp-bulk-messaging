'use client';

import { useQuery } from '@tanstack/react-query';
import type { PaymentDisplay, PaymentSource, PaymentStatus } from '@wbm/shared';
import Link from 'next/link';
import { useState } from 'react';
import { PaymentsExportButton, PaymentsSummaryPanel, defaultPeriod } from '@/components/payments/payments-summary';
import { RequirePermission } from '@/components/require-permission';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { DataTable, type Column } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/empty-state';
import { api } from '@/lib/api-client';
import { PAYMENT_DISPLAY_LABEL, PAYMENT_DISPLAY_TONE, PAYMENT_SOURCE_LABEL, paymentMoney, paymentsKeys, type PaymentRequest } from '@/lib/payments';
import { Can } from '@/lib/permissions';

const TONE_VARIANT = { neutral: 'secondary', good: 'success', warn: 'warning', bad: 'destructive' } as const;
const STATUSES: PaymentStatus[] = ['WAITING', 'PAID', 'EXPIRED', 'CANCELLED', 'REFUNDED'];
const SOURCES: PaymentSource[] = ['INBOX', 'FLOW', 'CAMPAIGN', 'API', 'STORE_ORDER', 'CHAT_ORDER'];

/** The payment requests' columns (feature 012): a table from 768 px, a card per request on phones. */
const PAYMENT_COLUMNS: Column<PaymentRequest>[] = [
  { id: 'customer', header: 'Customer', cell: (r) => r.contactName ?? r.phone ?? '—' },
  {
    id: 'what',
    header: 'What for',
    role: 'primary',
    cell: (r) => (
      <Link href={`/payments/${r.id}`} className="font-medium hover:underline inline-flex min-h-11 items-center lg:min-h-0">
        {r.description}
      </Link>
    ),
  },
  { id: 'amount', header: 'Amount', cell: (r) => <span className="tabular-nums">{paymentMoney(r.amountMinor, r.currency)}</span> },
  {
    id: 'status',
    header: 'Status',
    role: 'status',
    cell: (r) => (
      <span className="flex flex-wrap items-center justify-end gap-1 md:justify-start">
        <Badge variant={TONE_VARIANT[PAYMENT_DISPLAY_TONE[r.display as PaymentDisplay] ?? 'neutral']}>{PAYMENT_DISPLAY_LABEL[r.display as PaymentDisplay] ?? r.display}</Badge>
        {r.isTest ? <Badge variant="outline">Test</Badge> : null}
      </span>
    ),
  },
  { id: 'source', header: 'Source', cell: (r) => PAYMENT_SOURCE_LABEL[r.source] },
  { id: 'made', header: 'Made', cell: (r) => <span className="whitespace-nowrap text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleString()}</span> },
];

/** Payments (feature 008): totals for a period, every payment request with filters, and the export (US4). */
export default function PaymentsPage() {
  return (
    <RequirePermission permission="payments.view">
      <Payments />
    </RequirePermission>
  );
}

function Payments() {
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const [page, setPage] = useState(1);
  const [period, setPeriod] = useState(defaultPeriod);
  const filters = { status: status || undefined, source: source || undefined, page, from: period.from, to: period.to };
  const query = useQuery({
    queryKey: paymentsKeys.requests(filters),
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), pageSize: '50', from: period.from, to: period.to });
      if (status) params.set('status', status);
      if (source) params.set('source', source);
      return api<{ items: PaymentRequest[]; total: number }>(`/payments/requests?${params.toString()}`);
    },
  });
  const items = query.data?.items ?? [];

  return (
    <div className="grid gap-6" data-pattern="L">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-h1 font-semibold tracking-tight">Payments</h1>
          <p className="text-sm text-muted-foreground">Payment requests from live chat, flows, campaigns, the API and orders.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Can permission="payments.view">
            <Button asChild variant="outline" size="sm">
              <Link href="/payments/settings">Settings</Link>
            </Button>
          </Can>
          <Button asChild variant="outline" size="sm">
            <Link href="/payments/gateway">Stripe connection</Link>
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-xs text-muted-foreground">
          From
          <Input type="date" aria-label="From" value={period.from} max={period.to} onChange={(e) => e.target.value && (setPeriod((p) => ({ ...p, from: e.target.value })), setPage(1))} />
        </label>
        <label className="grid gap-1 text-xs text-muted-foreground">
          To
          <Input type="date" aria-label="To" value={period.to} min={period.from} onChange={(e) => e.target.value && (setPeriod((p) => ({ ...p, to: e.target.value })), setPage(1))} />
        </label>
        <NativeSelect aria-label="Status" value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.charAt(0) + s.slice(1).toLowerCase()}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect aria-label="Source" value={source} onChange={(e) => (setSource(e.target.value), setPage(1))}>
          <option value="">All sources</option>
          {SOURCES.map((s) => (
            <option key={s} value={s}>
              {PAYMENT_SOURCE_LABEL[s]}
            </option>
          ))}
        </NativeSelect>
        <PaymentsExportButton from={period.from} to={period.to} status={status || undefined} source={source || undefined} />
      </div>
      <PaymentsSummaryPanel from={period.from} to={period.to} source={source || undefined} />
      <DataTable
        caption="Payment requests"
        testId="payments-table"
        columns={PAYMENT_COLUMNS}
        rows={query.data ? items : undefined}
        rowKey={(r) => r.id}
        loading={query.isLoading}
        empty={<EmptyState art="payments" title="No payment requests yet." description="Requests sent from live chat, flows, campaigns, the API and orders show here with their status." />}
      />
      {query.data && query.data.total > 50 ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <Button variant="outline" size="sm" disabled={page * 50 >= query.data.total} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      ) : null}
    </div>
  );
}
