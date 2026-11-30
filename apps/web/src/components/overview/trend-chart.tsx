'use client';

import { useEffect, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps, type TooltipValueType } from 'recharts';
import { formatNumber } from '@/lib/format';

// Feature 012 (T070, US5): messages per day for 7 or 30 days. Two series only (Sent, Read), whose token
// colours pass the colour-vision checks for every pair (dataviz validator: lagoon chart-1 and iris
// chart-3, all-pairs CVD ΔE 18.8). 2px lines, an area wash for Sent, end dots with a surface ring,
// hairline horizontal grid, a crosshair tooltip with both values, a legend, and a table of the numbers.
// Loaded with next/dynamic, so the chart library never sits in a page's first load.

export interface TrendDay {
  day: string;
  sent: number;
  read: number;
}

const SERIES = [
  { key: 'sent', label: 'Sent', token: '--chart-1' },
  { key: 'read', label: 'Read', token: '--chart-3' },
] as const;

/** The token colours as the browser resolves them (SVG attributes cannot read CSS variables everywhere). */
function useTokens(names: readonly string[]): Record<string, string> {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    setValues(Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name).trim()])));
  }, [names.join('|')]); // The names, joined: a stable dependency for a new array each render.
  return values;
}

const dayLabel = (day: string) => new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const compact = (n: number) => (n >= 10_000 ? new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(n) : formatNumber(n));

function TrendTooltip({ active, payload, label }: TooltipContentProps<TooltipValueType, number | string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-overlay">
      <p className="mb-1 font-medium">{dayLabel(String(label))}</p>
      {SERIES.map((series) => {
        const item = payload.find((p) => p.dataKey === series.key);
        return (
          <p key={series.key} className="flex items-center gap-2">
            <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ backgroundColor: item?.color }} />
            <span className="font-semibold tabular-nums">{formatNumber(Number(item?.value ?? 0))}</span>
            <span className="text-muted-foreground">{series.label}</span>
          </p>
        );
      })}
    </div>
  );
}

/** The end dot of a line: 8 px, filled with the series colour, with a 2 px ring in the card colour. */
function endDot(lastIndex: number, color: string | undefined, ring: string | undefined) {
  return function Dot(props: { cx?: number; cy?: number; index?: number }) {
    if (props.index !== lastIndex || props.cx === undefined || props.cy === undefined) return <g key={props.index} />;
    return <circle key={props.index} cx={props.cx} cy={props.cy} r={4} fill={color} stroke={ring} strokeWidth={2} />;
  };
}

export default function TrendChart({ days }: { days: TrendDay[] }) {
  const tokens = useTokens([...SERIES.map((s) => s.token), '--card', '--border', '--muted-foreground']);
  const [showTable, setShowTable] = useState(false);
  const last = days.at(-1);
  const ready = Boolean(tokens['--chart-1']);
  const tick = { fill: tokens['--muted-foreground'], fontSize: 12 };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* The legend, with the last day's values: identity never rests on colour alone. */}
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Lines">
          {SERIES.map((series) => (
            <li key={series.key} className="flex items-center gap-2">
              <span aria-hidden className="h-0.5 w-4 rounded-full" style={{ backgroundColor: tokens[series.token] }} />
              {series.label}
              {last ? <span className="text-muted-foreground tabular-nums">{formatNumber(last[series.key])} on the last day</span> : null}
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
                <th scope="col" className="px-3 py-2">Day</th>
                <th scope="col" className="px-3 py-2 text-right">Sent</th>
                <th scope="col" className="px-3 py-2 text-right">Read</th>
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
        <div className="h-64 w-full" role="img" aria-label={`Messages sent and read per day, ${dayLabel(days[0]!.day)} to ${dayLabel(last!.day)}`}>
          {ready ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={days} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={tokens['--border']} strokeWidth={1} />
                <XAxis dataKey="day" tickFormatter={dayLabel} tick={tick} axisLine={false} tickLine={false} minTickGap={24} interval="preserveStartEnd" />
                <YAxis tickFormatter={compact} tick={tick} axisLine={false} tickLine={false} width={48} allowDecimals={false} />
                <Tooltip content={(props) => <TrendTooltip {...props} />} cursor={{ stroke: tokens['--muted-foreground'], strokeWidth: 1 }} isAnimationActive={false} />
                <Area
                  type="monotone"
                  dataKey="sent"
                  name="Sent"
                  stroke={tokens['--chart-1']}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  fill={tokens['--chart-1']}
                  fillOpacity={0.1}
                  dot={endDot(days.length - 1, tokens['--chart-1'], tokens['--card'])}
                  activeDot={{ r: 5, stroke: tokens['--card'], strokeWidth: 2 }}
                />
                <Line
                  type="monotone"
                  dataKey="read"
                  name="Read"
                  stroke={tokens['--chart-3']}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  dot={endDot(days.length - 1, tokens['--chart-3'], tokens['--card'])}
                  activeDot={{ r: 5, stroke: tokens['--card'], strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : null}
        </div>
      )}
    </div>
  );
}
