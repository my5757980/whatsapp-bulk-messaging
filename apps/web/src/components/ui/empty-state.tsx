'use client';

import dynamic from 'next/dynamic';
import type { ComponentType, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './button';

type Variant = 'empty' | 'nothing-found' | 'error' | 'no-access' | 'offline';
type Art = ComponentType<{ decorative?: boolean; className?: string }>;

// The pictures load after the page, from their own chunk (FR-034); a box of their size holds the place.
const placeholder = () => <div aria-hidden className="aspect-[4/3] w-full" />;
const ILLUSTRATION: Record<Variant, Art> = {
  empty: dynamic(() => import('@/components/illustrations').then((m) => m.EmptyIllustration), { ssr: false, loading: placeholder }),
  'nothing-found': dynamic(() => import('@/components/illustrations').then((m) => m.NothingFoundIllustration), { ssr: false, loading: placeholder }),
  error: dynamic(() => import('@/components/illustrations').then((m) => m.ErrorIllustration), { ssr: false, loading: placeholder }),
  'no-access': dynamic(() => import('@/components/illustrations').then((m) => m.NoAccessIllustration), { ssr: false, loading: placeholder }),
  offline: dynamic(() => import('@/components/illustrations').then((m) => m.OfflineIllustration), { ssr: false, loading: placeholder }),
};

/**
 * What a screen with nothing to show says (feature 012, FR-023–FR-025, research R9): an illustration, the
 * screen's purpose in one sentence, and the next action, shown only when the member may take it (pass no
 * `action` otherwise). The "nothing found" variant offers to clear the filters.
 */
export function EmptyState({
  variant = 'empty',
  title,
  description,
  action,
  onClearFilters,
  illustration,
  className,
}: {
  variant?: Variant;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  onClearFilters?: () => void;
  /** A screen-specific illustration (US4); the variant's own is used otherwise. */
  illustration?: ReactNode;
  className?: string;
}) {
  const Art = ILLUSTRATION[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      data-empty-state={variant}
      className={cn('mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-10 text-center', className)}
    >
      <div className="w-40 sm:w-48">{illustration ?? <Art decorative />}</div>
      <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
      {(action || (variant === 'nothing-found' && onClearFilters)) && (
        <div className="mt-1 flex flex-wrap justify-center gap-2">
          {variant === 'nothing-found' && onClearFilters && (
            <Button variant="outline" onClick={onClearFilters}>
              Clear filters
            </Button>
          )}
          {action}
        </div>
      )}
    </div>
  );
}
