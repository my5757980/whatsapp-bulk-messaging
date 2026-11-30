'use client';

import { LazyMotion, MotionConfig } from 'motion/react';
import type { ReactNode } from 'react';

/** The animation features load after the first paint, from their own chunk. */
const loadFeatures = () => import('./motion-features').then((module) => module.default);

/**
 * Motion for the whole app (feature 012, research R7): only the `m` components and the small LazyMotion
 * core ship with the page; the DOM animation features (about 15 KB) load right after, so no route pays for
 * them up front (FR-034). Until they arrive, elements show in their final state, which is also what
 * reduced motion shows. `reducedMotion="user"` turns transform and layout animations off when the device
 * asks for reduced motion (FR-020). `strict` keeps anyone from using the heavier `motion.*` components.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
