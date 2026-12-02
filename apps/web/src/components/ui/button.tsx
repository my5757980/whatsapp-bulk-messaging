import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

// Feature 013 (DESIGN.md "Shape and depth", "Motion"): Relay buttons. Below 1024 px every button is at
// least 44 px (touch layouts, 012 FR-008). Hover answers in 140 ms, a press sinks by a pixel, focus shows
// the lagoon ring, and a busy button keeps its width, shows a spinner and says so to screen readers.
export const buttonVariants = cva(
  'relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-[color,background-color,border-color,box-shadow,translate] duration-(--dur-fast) ease-out active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress max-lg:min-h-11 max-lg:min-w-11 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-soft hover:bg-primary/90 hover:shadow-raised active:shadow-press',
        destructive: 'bg-destructive text-destructive-foreground shadow-soft hover:bg-destructive/90 active:shadow-press',
        outline: 'border border-border bg-card text-foreground shadow-soft hover:border-input/60 hover:bg-mist/60 active:shadow-press',
        secondary: 'bg-mist text-mist-foreground hover:bg-mist/70 active:shadow-press',
        ghost: 'text-foreground hover:bg-accent hover:text-accent-foreground',
        link: 'text-primary underline-offset-4 hover:underline active:translate-y-0',
        ai: 'bg-ai text-ai-foreground shadow-soft hover:bg-ai/90 hover:shadow-raised active:shadow-press',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-11 px-6 text-base',
        icon: 'h-9 w-9 max-lg:min-w-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Work in progress: disabled, a spinner before the label, and `aria-busy` for screen readers. */
  busy?: boolean;
}

export function Button({ className, variant, size, asChild = false, busy = false, disabled, children, ...props }: ButtonProps) {
  if (asChild) {
    return (
      <Slot className={cn(buttonVariants({ variant, size }), className)} {...props}>
        {children}
      </Slot>
    );
  }
  return (
    <button className={cn(buttonVariants({ variant, size }), className)} disabled={disabled || busy} aria-busy={busy || undefined} {...props}>
      {busy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}
