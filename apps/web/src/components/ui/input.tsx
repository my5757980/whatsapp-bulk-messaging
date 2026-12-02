import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * Shared field look (feature 013, DESIGN.md): a hairline field with a faint inset, a darker edge on hover
 * and a lagoon edge with a soft halo on focus; invalid fields turn the edge and halo red. 16 px text on
 * phones so iOS does not zoom on focus; 44 px tall on touch (012).
 */
export const fieldClass =
  'flex h-9 w-full min-w-0 rounded-md border border-input bg-card px-3 py-1 text-base shadow-press transition-[border-color,box-shadow] duration-(--dur-fast) placeholder:text-muted-foreground hover:border-foreground/45 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/15 md:text-sm max-lg:min-h-11';

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return <input type={type} className={cn(fieldClass, className)} {...props} />;
}
