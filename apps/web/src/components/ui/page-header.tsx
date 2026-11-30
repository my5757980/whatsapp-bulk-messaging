'use client';

import { MoreHorizontal } from 'lucide-react';
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useMediaQuery } from '@/lib/use-media-query';
import { cn } from '@/lib/utils';
import { Button } from './button';

/**
 * The "More actions" menu of a phone-width header: a button and a small panel, closed by a tap outside,
 * Escape or choosing an action. A few lines instead of a popover library on every page (FR-034).
 */
function MoreActions({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={box} className="relative sm:hidden">
      <Button variant="outline" size="icon" aria-label="More actions" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((value) => !value)}>
        <MoreHorizontal className="h-4 w-4" aria-hidden />
      </Button>
      {open ? (
        <div
          id={panelId}
          className="absolute right-0 top-full z-40 mt-2 grid w-60 gap-2 rounded-lg border bg-popover p-2 text-popover-foreground shadow-overlay motion-safe:animate-rise [&>*]:w-full [&>*]:justify-start"
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('a, button')) setOpen(false);
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}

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
  // Only phone widths have the More menu, so wider screens never hold a second, hidden copy of it.
  const narrow = useMediaQuery('(max-width: 639.98px)');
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
            {others.length > 0 && narrow && <MoreActions>{others}</MoreActions>}
            {primary}
          </div>
        )}
      </div>
      {children}
    </header>
  );
}
