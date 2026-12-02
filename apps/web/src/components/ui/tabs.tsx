'use client';

import * as TabsPrimitive from '@radix-ui/react-tabs';
import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const Tabs = TabsPrimitive.Root;

/**
 * Feature 012: a tab strip that scrolls sideways inside itself instead of widening the page (FR-001); the
 * wrapper's inline-size containment keeps the tabs' total width from widening the page around it.
 * Feature 013 (DESIGN.md "Motion"): the active tab sits on one thumb that slides to the tab chosen, so the
 * eye follows the change; until it is measured (and in print) the active tab paints its own background.
 */
export function TabsList({ className, children, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  const list = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ x: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const box = list.current;
    if (!box) return;
    const place = () => {
      const active = box.querySelector<HTMLElement>('[role="tab"][data-state="active"]');
      setThumb(active ? { x: active.offsetLeft, width: active.offsetWidth } : null);
    };
    place();
    const changes = new MutationObserver(place);
    changes.observe(box, { attributes: true, subtree: true, attributeFilter: ['data-state'] });
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    sizes?.observe(box);
    return () => {
      changes.disconnect();
      sizes?.disconnect();
    };
  }, []);

  return (
    <div className="max-w-full [contain:inline-size]">
      <TabsPrimitive.List
        ref={list}
        data-thumb={thumb ? '' : undefined}
        className={cn(
          'relative isolate inline-flex min-h-10 max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-muted p-1 text-muted-foreground [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
          className,
        )}
        {...props}
      >
        {thumb ? (
          <span
            aria-hidden
            data-tab-thumb
            className="pointer-events-none absolute inset-y-1 left-0 -z-10 rounded-md bg-card shadow-soft transition-[translate,width] duration-(--dur-base) ease-(--ease-out-expo) print:hidden"
            style={{ translate: `${thumb.x}px 0`, width: thumb.width }}
          />
        ) : null}
        {children}
      </TabsPrimitive.List>
    </div>
  );
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-[color,background-color,box-shadow] duration-(--dur-fast) hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-soft max-lg:min-h-11 [[data-thumb]_&]:data-[state=active]:bg-transparent [[data-thumb]_&]:data-[state=active]:shadow-none',
        className,
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn('mt-4 focus-visible:outline-none', className)} {...props} />;
}
