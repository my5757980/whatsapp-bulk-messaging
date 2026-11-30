import type { ReactNode } from 'react';
import {
  EmptyIllustration,
  ErrorIllustration,
  NoAccessIllustration,
  NothingFoundIllustration,
  OfflineIllustration,
} from '@/components/illustrations';
import { cn } from '@/lib/utils';
import { Button } from './button';

type Variant = 'empty' | 'nothing-found' | 'error' | 'no-access' | 'offline';

const ILLUSTRATION: Record<Variant, (props: { decorative?: boolean; className?: string }) => ReactNode> = {
  empty: EmptyIllustration,
  'nothing-found': NothingFoundIllustration,
  error: ErrorIllustration,
  'no-access': NoAccessIllustration,
  offline: OfflineIllustration,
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
