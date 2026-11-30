import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * A form's main buttons (feature 012, FR-006): stuck to the bottom of the screen on phones, above the
 * keyboard (the 011 viewport resizes with it) and the home indicator; in place from 640 px.
 */
export function StickyActions({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'sticky bottom-0 z-20 -mx-4 flex flex-wrap justify-end gap-2 border-t bg-card/95 px-4 py-3 backdrop-blur pb-[max(0.75rem,env(safe-area-inset-bottom))]',
        'sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none',
        'max-sm:[&>*]:flex-1',
        className,
      )}
      data-sticky-actions
    >
      {children}
    </div>
  );
}
