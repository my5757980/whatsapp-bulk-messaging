'use client';

import type { CSSProperties } from 'react';
import { Toaster as SonnerToaster, toast } from 'sonner';

// Feature 013 (DESIGN.md "Shape and depth"): toasts are floating layers in the Relay tones — white, a
// hairline, the overlay shadow and the item radius — with the outcome carried by the icon's colour and the
// words, not by a coloured slab. Sonner keeps its stacking, swipe and enter/leave motion.
const THEME = {
  '--normal-bg': 'var(--card)',
  '--normal-border': 'var(--border)',
  '--normal-text': 'var(--card-foreground)',
  '--border-radius': 'calc(var(--radius) + 2px)',
} as CSSProperties;

export function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      closeButton
      style={THEME}
      toastOptions={{
        classNames: {
          toast: 'font-sans shadow-overlay',
          title: 'text-sm font-semibold',
          description: 'text-sm text-muted-foreground',
          success: '[&_[data-icon]]:text-success',
          error: '[&_[data-icon]]:text-destructive',
          warning: '[&_[data-icon]]:text-marigold-soft-foreground',
          info: '[&_[data-icon]]:text-read',
          closeButton: 'border-border bg-card text-muted-foreground hover:text-foreground',
        },
      }}
    />
  );
}

export { toast };
