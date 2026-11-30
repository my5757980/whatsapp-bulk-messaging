'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Reveal-on-scroll for sections of longer pages (feature 012, FR-018): a fade and a rise of 12 px, once,
 * when the section first comes into view. Plain CSS transitions under `motion-safe`, so with reduced
 * motion the section is simply there, and without IntersectionObserver it shows at once. No animation
 * library: an observer and two classes are all it needs, so pages that use it stay light.
 */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }
    // Any part in view counts (a tall section may never be 15 % visible); the bottom edge waits a little.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-reveal={shown ? 'in' : 'waiting'}
      style={delay ? { transitionDelay: `${delay}s` } : undefined}
      className={cn(
        'motion-safe:transition-[opacity,translate] motion-safe:duration-300 motion-safe:ease-soft',
        !shown && 'motion-safe:translate-y-3 motion-safe:opacity-0',
        className,
      )}
    >
      {children}
    </div>
  );
}
