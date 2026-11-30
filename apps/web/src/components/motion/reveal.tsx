'use client';

import * as m from 'motion/react-m';
import type { ReactNode } from 'react';
import { MotionScope } from './motion-scope';

/**
 * Reveal-on-scroll for sections of longer pages (feature 012, FR-018): a fade and a rise of at most
 * 12 px, once, when the section first comes into view. With reduced motion only the fade remains (and
 * the CSS reduced-motion block makes it instant). Without IntersectionObserver, Motion shows the content.
 */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <MotionScope>
      <m.div
        className={className}
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.32, delay, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </m.div>
    </MotionScope>
  );
}
