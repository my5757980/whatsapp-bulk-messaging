'use client';

import * as m from 'motion/react-m';
import type { ComponentProps, ReactNode } from 'react';
import { staggerDelay } from '@/lib/design/motion';
import { MotionScope } from './motion-scope';

// The timings live in lib/design/motion.ts, shared with the CSS staggers of lists (no library there).
export { STAGGER_MAX_ITEMS, STAGGER_STEP_S, staggerDelay } from '@/lib/design/motion';

type StaggerItemProps = Omit<ComponentProps<typeof m.div>, 'initial' | 'animate' | 'transition'> & {
  index: number;
  children: ReactNode;
};

/** One card that rises in with its staggered delay, for screens that already use Motion (home, the guide). */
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
