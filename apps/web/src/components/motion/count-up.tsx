'use client';

import { useEffect, useRef, useState } from 'react';

/** At most 600 ms (FR-019). */
export const COUNT_UP_MS = 600;

/** The same ease-out as the rest of the motion (cubic-bezier(0.22, 1, 0.36, 1), close enough for a number). */
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** In a browser that can watch visibility, without a reduced-motion setting. */
function canCount(): boolean {
  return typeof window !== 'undefined' && typeof IntersectionObserver !== 'undefined' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * A summary number that counts up when it first comes into view (feature 012, FR-018). With reduced
 * motion, or before it is seen, the final value shows; screen readers always get the final value. Once it
 * stops, the number is plain text again (one copy), so copying it or reading it back gives the value.
 * Plain requestAnimationFrame, so a number never loads the animation library (FR-034).
 */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString() }: { value: number; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  // Starts at 0 when it will count, so a number in view does not flash its final value first. These
  // numbers render in the browser only (the dashboard waits for the member), so there is no server copy.
  const [shown, setShown] = useState(() => (canCount() ? 0 : value));
  const started = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || started.current || !canCount()) {
      setShown(value);
      return;
    }
    let frame = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        started.current = true;
        const start = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - start) / COUNT_UP_MS);
          setShown(t >= 1 ? value : value * easeOut(t));
          if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 0.2 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  // A later change of value (live data) shows at once.
  useEffect(() => {
    if (started.current) setShown(value);
  }, [value]);

  return (
    <span ref={ref} className="tabular-nums">
      {shown === value ? (
        format(value)
      ) : (
        <>
          <span aria-hidden>{format(shown)}</span>
          <span className="sr-only">{format(value)}</span>
        </>
      )}
    </span>
  );
}
