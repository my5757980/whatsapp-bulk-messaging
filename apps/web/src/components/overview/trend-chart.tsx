'use client';

import { useEffect, useState } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps, type TooltipValueType } from 'recharts';
import { formatNumber } from '@/lib/format';
import { dayLabel, TREND_SERIES, type TrendDay } from '@/lib/overview';

// Feature 012 (T070, US5): the drawing of messages per day, inside the box `Trend` sizes (trend.tsx). Two
// series only: Sent in lagoon (chart-1) and Read in the read-receipt blue (chart-2, feature 013), dashed so
// the two never rest on colour alone. 2px lines, an area wash for Sent, end dots with a surface ring,
// hairline horizontal grid and a crosshair tooltip with both values.
// Loaded with next/dynamic, so the chart library never sits in a page's first load.

/** The token colours as the browser resolves them (SVG attributes cannot read CSS variables everywhere). */
function useTokens(names: readonly string[]): Record<string, string> {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    setValues(Object.fromEntries(names.map((name) => [name, style.getPropertyValue(name).trim()])));
  }, [names.join('|')]); // The names, joined: a stable dependency for a new array each render.
  return values;
}

const compact = (n: number) => (n >= 10_000 ? new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 }).format(n) : formatNumber(n));

function TrendTooltip({ active, payload, label }: TooltipContentProps<TooltipValueType, number | string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-overlay">
      <p className="mb-1 font-medium">{dayLabel(String(label))}</p>
      {TREND_SERIES.map((series) => {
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

export default function TrendCanvas({ days }: { days: TrendDay[] }) {
  const tokens = useTokens([...TREND_SERIES.map((s) => s.token), '--card', '--border', '--muted-foreground']);
  if (!tokens['--chart-1']) return null;
  const tick = { fill: tokens['--muted-foreground'], fontSize: 12 };

  return (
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
          stroke={tokens['--chart-2']}
          strokeWidth={2}
          strokeDasharray="6 4"
          strokeLinejoin="round"
          strokeLinecap="round"
          dot={endDot(days.length - 1, tokens['--chart-2'], tokens['--card'])}
          activeDot={{ r: 5, stroke: tokens['--card'], strokeWidth: 2 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
