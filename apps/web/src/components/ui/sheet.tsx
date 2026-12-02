'use client';

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// Feature 011 (T028): a bottom sheet for the phone app, on the same dialog primitive. Unlike the
// dialog's phone styling, it stays a sheet on any width, since the phone app is a narrow column.
// Feature 012 adds `side`: the dashboard's menu drawer and step inspectors slide in from a side.

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

const SIDE_CLASS = {
  bottom:
    'inset-x-0 bottom-0 mx-auto max-h-[90dvh] w-full max-w-md rounded-t-2xl pb-[max(1rem,env(safe-area-inset-bottom))] data-[state=open]:animate-sheet-up data-[state=closed]:animate-sheet-down',
  left: 'inset-y-0 left-0 h-dvh w-[min(20rem,85vw)] rounded-r-2xl data-[state=open]:animate-sheet-in-left data-[state=closed]:animate-sheet-out-left',
  right: 'inset-y-0 right-0 h-dvh w-[min(26rem,92vw)] rounded-l-2xl data-[state=open]:animate-sheet-in data-[state=closed]:animate-sheet-out',
} as const;

export function SheetContent({
  className,
  children,
  title,
  side = 'bottom',
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { title: string; side?: keyof typeof SIDE_CLASS }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] data-[state=open]:animate-scrim-in data-[state=closed]:animate-scrim-out" />
      <DialogPrimitive.Content
        className={cn('fixed z-50 grid content-start gap-3 overflow-y-auto border bg-card p-4 text-card-foreground shadow-overlay', SIDE_CLASS[side], className)}
        aria-describedby={undefined}
        {...props}
      >
        <div className="flex items-center justify-between gap-2">
          <DialogPrimitive.Title className="font-display text-base font-semibold">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Close aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground">
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        </div>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
