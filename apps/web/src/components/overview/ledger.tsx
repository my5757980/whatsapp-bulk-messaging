'use client';

import { formatMinor } from '@wbm/shared';
import Link from 'next/link';
import { formatNumber } from '@/lib/format';
import type { Overview } from '@/lib/overview';
import { cn } from '@/lib/utils';

interface Entry {
  key: string;
  label: string;
  value: string;
  hint: string;
  href: string;
  /** Someone is waiting on a person: the hint carries a marigold dot (DESIGN.md "Colour"). */
  waiting?: boolean;
}

/** The entries a member's sections allow, in the order a manager reads them. */
function entriesFor(o: Overview, withJourney: boolean): Entry[] {
  const entries: Entry[] = [];
  // The journey band shows sent and replied; members without it see them here.
  if (o.messages && !withJourney) {
    const t = o.messages.totals;
    entries.push({ key: 'sent', label: 'Messages sent', value: formatNumber(t.sent), hint: t.sent ? `${formatNumber(t.read)} read` : 'None in this period', href: '/reports' });
    entries.push({ key: 'replied', label: 'Replied', value: formatNumber(t.replied), hint: 'Wrote back within 3 days', href: '/reports' });
  }
  if (o.chats) {
    const waiting = o.chats.waiting;
    entries.push({
      key: 'chats',
      label: 'Open chats',
      value: formatNumber(o.chats.open),
      hint: waiting > 0 ? `${formatNumber(waiting)} waiting for an agent` : `${formatNumber(o.chats.taken)} taken by the team`,
      href: '/inbox',
      waiting: waiting > 0,
    });
  }
  if (o.campaigns) {
    entries.push({ key: 'campaigns', label: 'Campaigns running', value: formatNumber(o.campaigns.running), hint: `${formatNumber(o.campaigns.scheduled)} scheduled`, href: '/campaigns' });
  }
  if (o.payments) {
    entries.push({ key: 'payments', label: 'Paid', value: formatMinor(o.payments.paidMinor, o.payments.currency), hint: `${formatNumber(o.payments.paidCount)} payments`, href: '/payments' });
  }
  if (o.ai) {
    entries.push({ key: 'ai', label: 'AI conversations', value: formatNumber(o.ai.conversations), hint: `${formatNumber(o.ai.handedOver)} handed to a person`, href: '/ai-agents' });
  }
  if (o.drips) {
    entries.push({ key: 'drips', label: 'Drips running', value: formatNumber(o.drips.active), hint: `${formatNumber(o.drips.enrolled)} contacts joined`, href: '/drips' });
  }
  if (o.ads) {
    entries.push({ key: 'ads', label: 'Chats from ads', value: formatNumber(o.ads.chats), hint: `${formatNumber(o.ads.active)} ads running`, href: '/ads' });
  }
  return entries;
}

/**
 * The home page's other numbers (feature 013, US3, DESIGN.md "Layout"): one ledger panel with hairline
 * dividers instead of a grid of identical cards — two columns on phones, three on laptops, up to six on
 * wide screens. Every entry is a link whose name starts with its label, and opens its page.
 */
export function OverviewLedger({ overview, withJourney }: { overview: Overview; withJourney: boolean }) {
  const entries = entriesFor(overview, withJourney);
  if (entries.length === 0) return null;
  // Hairlines between entries: each entry draws its top and left edge, and the list sits one pixel outside
  // the panel on every side, so the outer edges hide under the panel's border and an empty last cell stays white.
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-soft">
    <ul
      data-testid="overview-ledger"
      className={cn('-m-px grid grid-cols-2 lg:grid-cols-3', entries.length >= 6 ? 'wide:grid-cols-6' : entries.length === 4 ? 'xl:grid-cols-4' : '')}
    >
      {entries.map((entry) => (
        <li key={entry.key} className="grid min-w-0 border-l border-t">
          <Link
            href={entry.href}
            className="group/entry grid min-w-0 content-start gap-1.5 p-4 transition-colors duration-(--dur-fast) hover:bg-mist/50 focus-visible:relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:p-5"
          >
            <span className="truncate text-sm font-medium text-muted-foreground group-hover/entry:text-foreground">{entry.label}</span>
            <span data-numeric className="font-display text-[clamp(1.25rem,0.95rem+1.6vw,1.75rem)] font-semibold leading-tight tracking-tight [overflow-wrap:anywhere]">
              {entry.value}
            </span>
            <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
              {entry.waiting ? <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-marigold" /> : null}
              <span className={cn('truncate', entry.waiting && 'font-medium text-marigold-soft-foreground')}>{entry.hint}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
    </div>
  );
}
