'use client';

import { animate, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

/** At most 600 ms (FR-019). */
export const COUNT_UP_MS = 600;

/**
 * A summary number that counts up when it first comes into view (feature 012, FR-018). With reduced
 * motion, or before it is seen, the final value shows; screen readers always get the final value.
 */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString() }: { value: number; format?: (n: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(value);
  const started = useRef(false);

  useEffect(() => {
    if (reduced || !inView || started.current) {
      setShown(value);
      return;
    }
    started.current = true;
    const controls = animate(0, value, { duration: COUNT_UP_MS / 1000, ease: [0.22, 1, 0.36, 1], onUpdate: setShown });
    return () => controls.stop();
  }, [value, inView, reduced]);

  return (
    <span ref={ref} className="tabular-nums">
      <span aria-hidden>{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
