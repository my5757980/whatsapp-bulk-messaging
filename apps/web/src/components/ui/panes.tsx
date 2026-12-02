'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, type ReactNode } from 'react';
import { activePane, paneHref, type PaneFrom } from '@/lib/design/panes';
import { cn } from '@/lib/utils';

/**
 * Multi-pane screens (feature 012, FR-005, research R5): live chat, designers, builders. The rules are
 * those of lib/design/panes.ts, done with container queries on this component, so the right panes show
 * on the first paint (no layout jump) and inside any parent width:
 * - under 42rem (672 px): only the active pane (`active`, normally the URL's `?pane=`);
 * - from 42rem: every pane whose `from` width is reached (`laptop` 60rem, `desktop` 64rem, `wide` 80rem).
 */
const FROM_CLASS: Record<PaneFrom, string> = {
  tablet: '',
  laptop: '@2xl:@max-[60rem]:hidden',
  desktop: '@2xl:@max-5xl:hidden',
  wide: '@2xl:@max-7xl:hidden',
};

export interface PaneDef {
  id: string;
  /** Accessible name of the pane region. */
  label: string;
  content: ReactNode;
  from?: PaneFrom;
  className?: string;
}

export function Panes({ panes, active, className }: { panes: PaneDef[]; active?: string | null; className?: string }) {
  const current = activePane(panes, active);
  return (
    <div className={cn('@container flex min-h-0 min-w-0 flex-1', className)}>
      {panes.map((pane) => (
        <section
          key={pane.id}
          aria-label={pane.label}
          data-pane={pane.id}
          data-active={pane.id === current || undefined}
          className={cn('flex min-h-0 min-w-0 flex-col', pane.id === current ? '' : '@max-2xl:hidden', FROM_CLASS[pane.from ?? 'tablet'], pane.className)}
        >
          {pane.content}
        </section>
      ))}
    </div>
  );
}

/** The `?pane=` of the current screen, and moves between panes that the phone's back button undoes. */
export function usePaneNavigation(param = 'pane') {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const active = search.get(param);
  const open = useCallback((paneId: string) => router.push(paneHref(pathname, search.toString(), paneId, param), { scroll: false }), [router, pathname, search, param]);
  return { active, open, back: () => router.back() };
}
