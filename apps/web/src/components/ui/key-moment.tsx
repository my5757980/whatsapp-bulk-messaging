'use client';

import { X } from 'lucide-react';
import Image, { type StaticImageData } from 'next/image';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ScreenArt } from '@/components/illustrations';
import { takeMoment, type Moment } from '@/lib/moments';
import { useGsapMoment } from '@/lib/motion/gsap';
import { Button } from './button';
import { ScreenPicture } from './empty-state';

/**
 * A key moment, shown once on the page a step leads to (feature 012, US4, T078): the number is connected,
 * the campaign is on its way. A picture, a sentence and a close button, on the mist surface; it never comes
 * back after a reload. Feature 013 (US4): a moment can carry one of the project's layered-paper pictures
 * (`photo`), which lifts off once — the campaign leaving — unless reduced motion is asked for.
 */
export function KeyMoment<K extends Moment['kind']>({
  kind,
  matches,
  art,
  photo,
  title,
  children,
}: {
  kind: K;
  /** Show it only for this moment (e.g. the campaign on screen). */
  matches?: (moment: Extract<Moment, { kind: K }>) => boolean;
  art: ScreenArt;
  /** A generated picture of the moment (src/assets/art); the SVG `art` stays the fallback. */
  photo?: StaticImageData;
  title: string | ((moment: Extract<Moment, { kind: K }>) => string);
  children?: ReactNode;
}) {
  const [moment, setMoment] = useState<Extract<Moment, { kind: K }> | null>(null);
  const taken = useRef(false);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    // Once per page (Strict Mode runs effects twice in development).
    if (taken.current) return;
    taken.current = true;
    const waiting = takeMoment(kind);
    if (waiting && (!matches || matches(waiting))) setMoment(waiting);
  }, [kind, matches]);

  useGsapMoment(
    root,
    (gsap, scope) => {
      const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });
      timeline.from(scope.querySelector('[data-moment-picture]'), { y: 20, rotation: -4, autoAlpha: 0, duration: 0.8 }, 0);
      timeline.from(scope.querySelectorAll('[data-moment-text]'), { y: 10, autoAlpha: 0, duration: 0.5, stagger: 0.08 }, 0.15);
      timeline.to(scope.querySelector('[data-moment-picture]'), { y: -4, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0.8);
    },
    [moment === null],
  );

  if (!moment) return null;
  const heading = typeof title === 'string' ? title : title(moment);
  return (
    <section
      ref={root}
      role="status"
      aria-label={heading}
      data-testid="key-moment"
      data-moment={kind}
      className="relative flex items-center gap-4 overflow-hidden rounded-2xl bg-mist p-3 pr-12 text-mist-foreground sm:gap-5 sm:p-4 sm:pr-14"
    >
      <div data-moment-picture className="w-20 shrink-0 sm:w-28">
        {photo ? (
          <Image src={photo} alt="" placeholder="blur" sizes="112px" className="aspect-square h-auto w-full rounded-xl object-cover" />
        ) : (
          <ScreenPicture art={art} decorative />
        )}
      </div>
      <div className="grid min-w-0 gap-1">
        <h2 data-moment-text className="font-display text-lg font-semibold tracking-tight text-foreground">
          {heading}
        </h2>
        {children ? (
          <div data-moment-text className="text-sm text-mist-foreground">
            {children}
          </div>
        ) : null}
      </div>
      <Button variant="ghost" size="icon" className="absolute right-2 top-2" aria-label="Close" onClick={() => setMoment(null)}>
        <X className="h-4 w-4" aria-hidden />
      </Button>
    </section>
  );
}
