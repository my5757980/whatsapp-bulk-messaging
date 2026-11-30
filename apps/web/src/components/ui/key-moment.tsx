'use client';

import { X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ScreenArt } from '@/components/illustrations';
import { takeMoment, type Moment } from '@/lib/moments';
import { Button } from './button';
import { ScreenPicture } from './empty-state';

/**
 * A key moment, shown once on the page a step leads to (feature 012, US4, T078): the number is connected,
 * the campaign is on its way. A picture, a sentence and a close button; it rises in unless reduced motion
 * is asked for, and it never comes back after a reload.
 */
export function KeyMoment<K extends Moment['kind']>({
  kind,
  matches,
  art,
  title,
  children,
}: {
  kind: K;
  /** Show it only for this moment (e.g. the campaign on screen). */
  matches?: (moment: Extract<Moment, { kind: K }>) => boolean;
  art: ScreenArt;
  title: string | ((moment: Extract<Moment, { kind: K }>) => string);
  children?: ReactNode;
}) {
  const [moment, setMoment] = useState<Extract<Moment, { kind: K }> | null>(null);
  const taken = useRef(false);
  useEffect(() => {
    // Once per page (Strict Mode runs effects twice in development).
    if (taken.current) return;
    taken.current = true;
    const waiting = takeMoment(kind);
    if (waiting && (!matches || matches(waiting))) setMoment(waiting);
  }, [kind, matches]);

  if (!moment) return null;
  return (
    <section
      role="status"
      aria-label={typeof title === 'string' ? title : title(moment)}
      data-testid="key-moment"
      data-moment={kind}
      className="relative flex items-center gap-3 overflow-hidden rounded-xl border border-primary/30 bg-primary-soft p-3 pr-12 shadow-soft motion-safe:animate-rise sm:gap-4 sm:p-4 sm:pr-14"
    >
      <div className="w-20 shrink-0 sm:w-28">
        <ScreenPicture art={art} decorative />
      </div>
      <div className="grid min-w-0 gap-1">
        <h2 className="font-display text-lg font-semibold tracking-tight text-primary-soft-foreground">{typeof title === 'string' ? title : title(moment)}</h2>
        {children ? <div className="text-sm text-primary-soft-foreground/85">{children}</div> : null}
      </div>
      <Button variant="ghost" size="icon" className="absolute right-2 top-2" aria-label="Close" onClick={() => setMoment(null)}>
        <X className="h-4 w-4" aria-hidden />
      </Button>
    </section>
  );
}
