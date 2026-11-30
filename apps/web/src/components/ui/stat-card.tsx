'use client';

import { ArrowDownRight, ArrowUpRight, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CountUp } from '@/components/motion/count-up';
import { cn } from '@/lib/utils';

/**
 * A summary number (feature 012, FR-018, FR-027): label, the number counting up when first seen, an
 * optional trend and a link to the page with the details. Clickable cards lift on hover.
 */
export function StatCard({
  label,
  value,
  format,
  hint,
  trend,
  href,
  icon: Icon,
  className,
}: {
  label: string;
  value: number;
  format?: (n: number) => string;
  hint?: ReactNode;
  /** Change against the previous period, in percent. */
  trend?: number | null;
  href?: string;
  icon?: LucideIcon;
  className?: string;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        {Icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-soft text-primary-soft-foreground">
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
          <CountUp value={value} format={format} />
        </span>
        {typeof trend === 'number' && Number.isFinite(trend) && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium',
              trend >= 0 ? 'bg-success-soft text-success-soft-foreground' : 'bg-danger-soft text-danger-soft-foreground',
            )}
          >
            {trend >= 0 ? <ArrowUpRight className="h-3 w-3" aria-hidden /> : <ArrowDownRight className="h-3 w-3" aria-hidden />}
            {Math.abs(Math.round(trend))}%
          </span>
        )}
      </div>
      {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
    </>
  );
  const frame = cn('grid min-w-0 content-start gap-2 rounded-lg border bg-card p-4 shadow-soft sm:p-5', className);
  if (!href) return <div className={frame}>{body}</div>;
  return (
    <Link href={href} className={cn(frame, 'transition-[box-shadow,transform] duration-150 hover:-translate-y-px hover:shadow-raised focus-visible:ring-2 focus-visible:ring-ring')}>
      {body}
    </Link>
  );
}
