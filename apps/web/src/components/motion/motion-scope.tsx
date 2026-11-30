'use client';

import { LazyMotion, MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';

/** The animation features load after the first paint, from their own chunk. */
const loadFeatures = () => import('./motion-features').then((module) => module.default);

/**
 * Motion around the parts that animate (feature 012, research R7, FR-034). Only screens that animate
 * something load the small `m` and LazyMotion core; the DOM animation features (about 15 KB) arrive
 * right after the first paint, and until then elements show in their final state, which is also what
 * reduced motion shows. `reducedMotion="user"` turns transform and layout animations off when the device
 * asks for reduced motion (FR-020). `strict` keeps anyone from using the heavier `motion.*` components.
 * Nested scopes are fine: the features module loads once.
 */
export function MotionScope({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
