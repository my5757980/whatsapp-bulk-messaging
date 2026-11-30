import type { HTMLAttributes, ReactNode } from 'react';
import { STAGGER_CLASS, staggerStyle } from '@/lib/design/motion';
import { cn } from '@/lib/utils';

// The timings live in lib/design/motion.ts, shared with the CSS staggers of lists.
export { STAGGER_MAX_ITEMS, STAGGER_STEP_S, staggerDelay } from '@/lib/design/motion';

/**
 * One card that rises in with its staggered delay (feature 012, FR-018): the same CSS entrance as list rows
 * (`motion-safe`, so nothing moves with reduced motion), with no animation library to load (FR-034).
 */
export function StaggerItem({ index, children, className, style, ...props }: HTMLAttributes<HTMLDivElement> & { index: number; children: ReactNode }) {
  return (
    <div className={cn(STAGGER_CLASS, className)} style={{ ...staggerStyle(index), ...style }} {...props}>
      {children}
    </div>
  );
}
