'use client';

import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

/**
 * A long value cut to one line, with the whole value one tap, click or Enter away (feature 012, FR-009):
 * names, numbers, IDs, links and template text never push a layout wider. `title` serves pointer hover.
 */
export function FullValue({ value, label, className }: { value: string; label?: string; className?: string }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          title={value}
          aria-label={label ? `${label}: ${value}` : value}
          className={cn('block min-w-0 max-w-full truncate rounded-sm text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
        >
          {value}
        </button>
      </PopoverTrigger>
      <PopoverContent className="break-words">
        {label && <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>}
        <p className="select-all">{value}</p>
      </PopoverContent>
    </Popover>
  );
}
