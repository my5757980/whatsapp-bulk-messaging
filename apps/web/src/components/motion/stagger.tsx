'use client';

import * as m from 'motion/react-m';
import type { ComponentProps, ReactNode } from 'react';
import { MotionScope } from './motion-scope';

/** Staggered entrances (feature 012, FR-018): 40 ms apart, only the first 8 items wait; the rest come at once. */
export const STAGGER_STEP_S = 0.04;
export const STAGGER_MAX_ITEMS = 8;

/** The entrance delay, in seconds, of the item at `index`. */
export function staggerDelay(index: number): number {
  return Math.min(Math.max(index, 0), STAGGER_MAX_ITEMS) * STAGGER_STEP_S;
}

type StaggerItemProps = Omit<ComponentProps<typeof m.div>, 'initial' | 'animate' | 'transition'> & {
  index: number;
  children: ReactNode;
};

/** One list item or card that rises in with its staggered delay. */
export function StaggerItem({ index, children, ...props }: StaggerItemProps) {
  return (
    <MotionScope>
      <m.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: staggerDelay(index), ease: [0.22, 1, 0.36, 1] }}
        {...props}
      >
        {children}
      </m.div>
    </MotionScope>
  );
}
