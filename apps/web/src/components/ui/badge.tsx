import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

// Feature 013 (DESIGN.md "Colour"): soft pills in the Relay tones, sentence case. Statuses use StatusBadge
// (one meaning everywhere); Badge stays for counts, kinds and labels. `waiting` is marigold: someone is
// waiting on a person; `read` is the read-receipt blue.
const badgeVariants = cva('inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', {
  variants: {
    variant: {
      default: 'border-transparent bg-primary-soft text-primary-soft-foreground',
      secondary: 'border-transparent bg-muted text-muted-foreground',
      destructive: 'border-transparent bg-danger-soft text-danger-soft-foreground',
      success: 'border-transparent bg-success-soft text-success-soft-foreground',
      warning: 'border-transparent bg-marigold-soft text-marigold-soft-foreground',
      waiting: 'border-transparent bg-marigold-soft text-marigold-soft-foreground',
      info: 'border-transparent bg-read-soft text-read-soft-foreground',
      read: 'border-transparent bg-read-soft text-read-soft-foreground',
      ai: 'border-transparent bg-ai-soft text-ai-soft-foreground',
      outline: 'border-border bg-card text-foreground',
    },
  },
  defaultVariants: { variant: 'default' },
});

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
