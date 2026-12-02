import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * Loading shapes (feature 012, FR-021, research R9): the size of the coming content, so nothing jumps when
 * it arrives. The shimmer stops with reduced motion (globals.css). Marked `data-skeleton` for the screen check.
 */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div data-skeleton aria-hidden className={cn('skeleton-shimmer animate-shimmer rounded-md', className)} {...props} />;
}

type Variant = 'list' | 'detail' | 'panes' | 'form' | 'home' | 'shell';

function Lines({ count, className }: { count: number; className?: string }) {
  return (
    <div className={cn('grid gap-2', className)}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={cn('h-3.5', i === count - 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  );
}

function ListShape() {
  return (
    <div className="grid gap-3">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-lg border bg-card p-4">
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />
        </div>
      ))}
    </div>
  );
}

function CardsGrid({ cards }: { cards: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: cards }, (_, i) => (
        <div key={i} className="grid gap-3 rounded-lg border bg-card p-5">
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-7 w-2/3" />
        </div>
      ))}
    </div>
  );
}

/** The loading screen of a page, by layout pattern; screen readers hear one short status. */
export function PageSkeleton({ variant = 'list', label = 'Loading content' }: { variant?: Variant; label?: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="grid gap-6" data-page-skeleton={variant}>
      <span className="sr-only">{label}</span>
      {variant !== 'shell' && (
        <div className="grid gap-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
      )}
      {variant === 'list' && <ListShape />}
      {variant === 'home' && (
        <>
          {/* Feature 013: the journey band and the ledger, so nothing moves when the numbers arrive (CLS). */}
          <div className="grid gap-5 rounded-2xl bg-mist p-5 sm:p-6">
            <Skeleton className="h-6 w-64 max-w-full" />
            <div className="grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="grid gap-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-9 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
              ))}
            </div>
            <Skeleton className="h-10 w-full rounded-full sm:h-12" />
          </div>
          <div className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="grid gap-2 border-l border-t p-4 sm:p-5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-7 w-16" />
                <Skeleton className="h-3 w-28" />
              </div>
            ))}
          </div>
          <div className="grid gap-4 rounded-xl border bg-card p-5">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-64 w-full rounded-lg" />
          </div>
        </>
      )}
      {variant === 'detail' && (
        <>
          <CardsGrid cards={4} />
          <div className="rounded-lg border bg-card p-5">
            <Lines count={5} />
          </div>
        </>
      )}
      {variant === 'form' && (
        <div className="grid max-w-2xl gap-5 rounded-lg border bg-card p-5">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="grid gap-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      )}
      {variant === 'panes' && (
        <div className="grid min-h-[60vh] gap-4 md:grid-cols-[18rem_1fr]">
          <div className="hidden md:block">
            <ListShape />
          </div>
          <div className="grid content-start gap-3 rounded-lg border bg-card p-5">
            <Skeleton className="h-10 w-2/3 rounded-2xl" />
            <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
            <Skeleton className="h-10 w-3/5 rounded-2xl" />
          </div>
        </div>
      )}
      {variant === 'shell' && (
        <div className="flex min-h-dvh">
          <div className="hidden w-64 bg-ink md:block" />
          <div className="grid flex-1 content-start gap-4 p-6">
            <Skeleton className="h-8 w-56" />
            <ListShape />
          </div>
        </div>
      )}
    </div>
  );
}

/** A few rows of a list or table inside a card, while it loads (feature 012, FR-021). */
export function RowsSkeleton({ rows = 4, label = 'Loading', className }: { rows?: number; label?: string; className?: string }) {
  return (
    <div role="status" aria-busy="true" className={cn('grid gap-3 p-4', className)}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
        </div>
      ))}
    </div>
  );
}
