'use client';

import type { OverviewRange } from '@/lib/overview';
import { cn } from '@/lib/utils';

const OPTIONS: Array<{ value: OverviewRange; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 days' },
  { value: '30d', label: '30 days' },
];

/** Today, the last 7 days or the last 30 days (feature 012, US5): a small segmented switch. */
export function PeriodSwitch({ value, onChange }: { value: OverviewRange; onChange: (range: OverviewRange) => void }) {
  return (
    <div role="group" aria-label="Period" className="inline-flex rounded-lg bg-muted p-1">
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            'rounded-md px-3 py-1.5 text-sm font-medium transition-[color,background-color,box-shadow] duration-150 max-lg:min-h-11',
            value === option.value ? 'bg-card text-foreground shadow-soft' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
