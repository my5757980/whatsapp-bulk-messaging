'use client';

import { Search } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { NavGroup } from '@/lib/design/nav';
import { cn } from '@/lib/utils';

// The search dialog and its library load the first time the search opens (FR-034).
const CommandPaletteDialog = dynamic(() => import('./command-palette-dialog').then((m) => m.CommandPaletteDialog), { ssr: false });

/**
 * Jump to any screen (feature 012, FR-003, research R6): Ctrl/⌘ K or the search button. Lists only the
 * screens the member may open, filtered as they type.
 */
export function CommandPalette({ groups, className }: { groups: NavGroup[]; className?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Mounted from the first opening on, so closing keeps its exit animation and reopening is instant.
  const [used, setUsed] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setUsed(true);
        setOpen((value) => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setUsed(true);
          setOpen(true);
        }}
        aria-keyshortcuts="Control+K"
        className={cn(
          'flex h-9 items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground shadow-soft transition-colors hover:bg-accent hover:text-foreground max-lg:min-h-11 max-sm:w-11 max-sm:justify-center max-sm:px-0',
          className,
        )}
      >
        <Search className="h-4 w-4 shrink-0" aria-hidden />
        {/* The visible words are the name (WCAG 2.5.3); on phones only the icon shows. */}
        <span className="sr-only sm:not-sr-only">Search…</span>
        <kbd className="ml-6 hidden rounded border bg-muted px-1.5 py-0.5 font-sans text-[11px] lg:inline">Ctrl K</kbd>
      </button>
      {used && <CommandPaletteDialog open={open} onOpenChange={setOpen} groups={groups} onGo={go} />}
    </>
  );
}
