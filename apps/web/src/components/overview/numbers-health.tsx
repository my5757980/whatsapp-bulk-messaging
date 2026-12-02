'use client';

import { Phone } from 'lucide-react';
import Link from 'next/link';
import { StatusBadge } from '@/components/ui/status-badge';
import type { Overview } from '@/lib/overview';

/** "10K a day" from Meta's tier name (TIER_10K), or a plain word when Meta has not said. */
function limit(tier: string | null): string {
  if (!tier) return 'Limit not known yet';
  const size = tier.replace(/^TIER_/, '');
  return size === 'UNLIMITED' ? 'No daily limit' : `Up to ${size} contacts a day`;
}

/** Each WhatsApp number's quality and daily limit as Meta reports them (feature 012, US5). Labels only. */
export function NumbersHealth({ numbers }: { numbers: NonNullable<Overview['numbers']> }) {
  return (
    <section aria-labelledby="numbers-health" className="grid gap-3 rounded-xl border bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between gap-2">
        <h2 id="numbers-health" className="font-display text-h3 font-semibold">
          Your numbers
        </h2>
        <Link href="/settings/numbers" className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline lg:min-h-0">
          Manage
        </Link>
      </div>
      {numbers.length === 0 ? (
        <p className="text-sm text-muted-foreground">No WhatsApp number is connected yet.</p>
      ) : (
        <ul className="grid gap-2">
          {numbers.map((n) => (
            <li key={n.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2">
              <span className="flex min-w-0 items-center gap-2">
                <Phone className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="truncate text-sm font-medium">{n.label}</span>
              </span>
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">{limit(n.tier)}</span>
                <StatusBadge domain="quality" value={n.quality} label={`Quality: ${n.quality.toLowerCase()}`} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
