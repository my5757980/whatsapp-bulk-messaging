'use client';

import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import type { ReactElement, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * A short label on hover or keyboard focus (feature 012, FR-003, FR-009). Never the only place for
 * important information: touch screens do not show tooltips.
 *
 * Each tooltip brings its own provider, so it works on any screen (the dashboard, the phone app, a dialog)
 * without a provider higher up. It opens after 300 ms and closes as soon as the pointer leaves, so it
 * never sits over the next thing clicked.
 */
export function Tooltip({
  content,
  children,
  side = 'top',
  className,
}: {
  content: ReactNode;
  children: ReactElement;
  side?: 'top' | 'right' | 'bottom' | 'left';
  className?: string;
}) {
  return (
    <TooltipPrimitive.Provider delayDuration={300} disableHoverableContent>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={side}
            sideOffset={6}
            className={cn('z-50 max-w-xs rounded-md bg-ink px-2.5 py-1.5 text-xs text-ink-foreground shadow-overlay data-[state=delayed-open]:animate-rise', className)}
          >
            {content}
            <TooltipPrimitive.Arrow className="fill-ink" />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
