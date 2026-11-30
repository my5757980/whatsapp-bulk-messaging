'use client';

import { MoreHorizontal } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

/**
 * The top of every page (feature 012, contracts/design-guide.md §3): the title in the display font, one
 * sentence of description, the main action, and the other actions. Below 640 px the other actions fold
 * into a "More" menu, so the header never pushes the page sideways.
 */
export function PageHeader({
  title,
  description,
  primary,
  actions,
  children,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** The main action, always visible. */
  primary?: ReactNode;
  /** Other actions: inline from 640 px, in a "More" menu below. Each should be a menu-friendly element. */
  actions?: ReactNode[];
  /** Sub-navigation or filters under the title. */
  children?: ReactNode;
  className?: string;
}) {
  const others = (actions ?? []).filter(Boolean).map((node, i) => <Fragment key={i}>{node}</Fragment>);
  return (
    <header className={cn('grid gap-4', className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="grid min-w-0 gap-1">
          <h1 className="font-display text-h1 font-semibold tracking-tight">{title}</h1>
          {description && <p className="max-w-[65ch] text-sm text-muted-foreground">{description}</p>}
        </div>
        {(primary || others.length > 0) && (
          <div className="flex flex-wrap items-center gap-2">
            {others.length > 0 && <div className="hidden flex-wrap items-center gap-2 sm:flex">{others}</div>}
            {others.length > 0 && (
              <div className="sm:hidden">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="icon" aria-label="More actions">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="grid w-60 gap-2 p-2 [&>*]:w-full [&>*]:justify-start">
                    {others}
                  </PopoverContent>
                </Popover>
              </div>
            )}
            {primary}
          </div>
        )}
      </div>
      {children}
    </header>
  );
}
