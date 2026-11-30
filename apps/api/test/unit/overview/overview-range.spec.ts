import { fillOverviewDays, overviewBounds, overviewDays, OverviewQuerySchema } from '@wbm/shared';
import { describe, expect, it } from 'vitest';

// T062 (feature 012, US5, data-model §4): the home page's ranges are local days in the company time zone,
// oldest first, with every day present (zero when nothing happened).

describe('overview days', () => {
  it('is today alone, or the last 7 or 30 days including today, oldest first', () => {
    expect(overviewDays('today', '2026-11-30')).toEqual(['2026-11-30']);
    expect(overviewDays('7d', '2026-11-30')).toEqual(['2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30']);
    const month = overviewDays('30d', '2026-03-01');
    expect(month).toHaveLength(30);
    expect(month[0]).toBe('2026-01-31');
    expect(month.at(-1)).toBe('2026-03-01');
  });

  it('fills days without figures with zeros', () => {
    const days = overviewDays('7d', '2026-11-30');
    const rows = fillOverviewDays(days, [{ day: '2026-11-26', sent: 5, delivered: 4, read: 2, replied: 1, failed: 1 }]);
    expect(rows.map((r) => r.day)).toEqual(days);
    expect(rows.find((r) => r.day === '2026-11-26')).toMatchObject({ sent: 5, delivered: 4, read: 2, replied: 1, failed: 1 });
    expect(rows.filter((r) => r.sent === 0)).toHaveLength(6);
  });
});

describe('overview bounds', () => {
  it('starts at local midnight in Dubai (UTC+4)', () => {
    // 01:30 on 30 November in Dubai is still 29 November in UTC.
    const now = new Date('2026-11-29T21:30:00Z');
    const today = overviewBounds('today', 'Asia/Dubai', now);
    expect(today.from).toBe('2026-11-30');
    expect(today.to).toBe('2026-11-30');
    expect(today.start.toISOString()).toBe('2026-11-29T20:00:00.000Z');
    expect(today.end.toISOString()).toBe('2026-11-30T20:00:00.000Z');
    const week = overviewBounds('7d', 'Asia/Dubai', now);
    expect(week.from).toBe('2026-11-24');
    expect(week.start.toISOString()).toBe('2026-11-23T20:00:00.000Z');
  });

  it('follows daylight saving time changes (New York, March)', () => {
    // 8 March 2026: clocks go forward at 02:00 local time (UTC-5 to UTC-4).
    const now = new Date('2026-03-09T15:00:00Z');
    const week = overviewBounds('7d', 'America/New_York', now);
    expect(week.from).toBe('2026-03-03');
    expect(week.to).toBe('2026-03-09');
    expect(week.start.toISOString()).toBe('2026-03-03T05:00:00.000Z');
    expect(week.end.toISOString()).toBe('2026-03-10T04:00:00.000Z');
  });
});

describe('overview query', () => {
  it('accepts today, 7d and 30d, defaults to 7d and refuses anything else', () => {
    expect(OverviewQuerySchema.parse({})).toEqual({ range: '7d' });
    expect(OverviewQuerySchema.parse({ range: '30d' })).toEqual({ range: '30d' });
    expect(OverviewQuerySchema.safeParse({ range: '90d' }).success).toBe(false);
    expect(OverviewQuerySchema.safeParse({ range: '7d', extra: '1' }).success).toBe(false);
  });
});
