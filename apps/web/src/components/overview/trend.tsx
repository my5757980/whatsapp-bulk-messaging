'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber } from '@/lib/format';
import { dayLabel, TREND_SERIES, type TrendDay } from '@/lib/overview';

// Only the drawing comes from the chart library, after the page (FR-034); its box has its final size from
// the start, so nothing moves when it arrives (CLS).
const TrendCanvas = dynamic(() => import('./trend-chart'), { ssr: false, loading: () => <Skeleton className="h-full w-full rounded-lg" /> });

const SWATCH: Record<(typeof TREND_SERIES)[number]['key'], string> = { sent: 'h-0.5 rounded-full bg-chart-1', read: 'border-t-2 border-dashed border-chart-2' };

/**
 * Messages per day on the home page (feature 012, T070, US5): the legend with the last day's values, the
 * chart, and the same numbers as a table for anyone who prefers them (FR-028).
 */
export function Trend({ days }: { days: TrendDay[] }) {
  const [showTable, setShowTable] = useState(false);
  const first = days[0];
  const last = days.at(-1);
  if (!first || !last) return null;

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* The legend, with the last day's values: identity never rests on colour alone. */}
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Lines">
          {TREND_SERIES.map((series) => (
            <li key={series.key} className="flex items-center gap-2">
              <span aria-hidden className={`w-4 ${SWATCH[series.key]}`} />
              {series.label}
              <span className="text-muted-foreground tabular-nums">{formatNumber(last[series.key])} on the last day</span>
            </li>
          ))}
        </ul>
        <button type="button" className="min-h-11 text-sm font-medium text-primary underline-offset-4 hover:underline lg:min-h-0" aria-expanded={showTable} onClick={() => setShowTable((v) => !v)}>
          {showTable ? 'Show the chart' : 'Show the numbers'}
        </button>
      </div>

      {showTable ? (
        <div className="max-h-72 overflow-auto rounded-lg border [contain:inline-size]">
          <table className="w-full text-sm">
            <caption className="sr-only">Messages per day</caption>
            <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2">
                  Day
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Sent
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  Read
                </th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.day} className="border-t">
                  <td className="px-3 py-1.5">{dayLabel(d.day)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatNumber(d.sent)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{formatNumber(d.read)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-64 w-full" role="img" aria-label={`Messages sent and read per day, ${dayLabel(first.day)} to ${dayLabel(last.day)}`}>
          <TrendCanvas days={days} />
        </div>
      )}
    </div>
  );
}
