'use client';

import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';

/**
 * Motion for the whole app (feature 012, research R7): only the DOM animation features load (`m` components,
 * about 20 KB in all), and `reducedMotion="user"` turns transform and layout animations off when the
 * device asks for reduced motion (FR-020). `strict` keeps anyone from using the heavier `motion.*` components.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
