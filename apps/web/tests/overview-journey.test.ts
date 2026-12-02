// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { journeyStages, ribbonPath } from '../src/lib/overview';

// T020 (feature 013, US3): the home band's message journey.

describe('journeyStages', () => {
  it('gives every stage its share of the messages sent, with Sent labelled for the whole', () => {
    const stages = journeyStages({ sent: 200, delivered: 190, read: 120, replied: 30 });
    expect(stages.map((s) => [s.key, s.label, s.value, s.share])).toEqual([
      ['sent', 'Messages sent', 200, 1],
      ['delivered', 'Delivered', 190, 0.95],
      ['read', 'Read', 120, 0.6],
      ['replied', 'Replied', 30, 0.15],
    ]);
  });

  it('has no shares when nothing was sent, and never more than the whole', () => {
    expect(journeyStages({ sent: 0, delivered: 0, read: 0, replied: 0 }).map((s) => s.share)).toEqual([0, 0, 0, 0]);
    expect(journeyStages({ sent: 10, delivered: 12, read: 3, replied: 1 })[1]!.share).toBe(1);
  });
});

describe('ribbonPath', () => {
  it('draws a closed ribbon across the width, as thick as each share at its stage', () => {
    const d = ribbonPath([1, 0.5, 0.5, 0.1], 400, 40);
    expect(d.startsWith('M0 ')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);
    // Stage centres sit at 12.5, 37.5, 62.5 and 87.5 % of the width; the first is full height.
    expect(d).toContain('50 0');
    expect(d).toContain('50 40');
    // Half the height at the second stage: 10 above the middle line to 10 below.
    expect(d).toContain('150 10');
    expect(d).toContain('150 30');
  });

  it('keeps a hairline when a stage is empty, so the ribbon never breaks', () => {
    const d = ribbonPath([1, 0, 0, 0], 400, 40);
    expect(d).toContain('350 19.5');
    expect(d).toContain('350 20.5');
  });
});
