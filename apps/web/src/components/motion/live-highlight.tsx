'use client';

import { useEffect, useState } from 'react';
import { HIGHLIGHT_CLASS, HIGHLIGHT_MS } from '@/lib/design/motion';
import { cn } from '@/lib/utils';

/**
 * A 1.2 s colour wash behind its parent's content when `watch` changes after the first render (feature
 * 012, T061): a chat row with news, a campaign total that moved. It never moves content or the reading
 * position: the wash is a layer placed behind the content (the parent needs `relative isolate`), started
 * afresh on every change and removed once it has run (a timer, so it also goes with reduced motion, where
 * there is no wash to see).
 */
export function LiveHighlight({ watch, className }: { watch: unknown; className?: string }) {
  const [last, setLast] = useState(watch);
  const [changes, setChanges] = useState(0);
  const [ended, setEnded] = useState(0);
  // Adjusting state while rendering (not in an effect), so the wash starts with the change itself.
  if (!Object.is(watch, last)) {
    setLast(watch);
    setChanges((n) => n + 1);
  }
  useEffect(() => {
    if (changes === 0) return;
    const timer = window.setTimeout(() => setEnded(changes), HIGHLIGHT_MS + 50);
    return () => window.clearTimeout(timer);
  }, [changes]);
  if (changes === 0 || ended === changes) return null;
  return (
    <span
      key={changes}
      aria-hidden
      data-live-highlight=""
      className={cn('pointer-events-none absolute inset-0 -z-10 rounded-[inherit]', HIGHLIGHT_CLASS, className)}
    />
  );
}
