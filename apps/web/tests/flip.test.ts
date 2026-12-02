// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { flipMoves } from '../src/lib/motion/flip';

// T028 (feature 013, FR-010): a chat that moves in the live chat list slides from where it was.

const tops = (entries: Array<[string, number]>) => new Map(entries);

describe('flipMoves', () => {
  it('gives every row that moved the distance it moved, newest first in the list', () => {
    const before = tops([
      ['a', 0],
      ['b', 64],
      ['c', 128],
    ]);
    const after = tops([
      ['c', 0],
      ['a', 64],
      ['b', 128],
    ]);
    expect(flipMoves(before, after)).toEqual([
      { id: 'c', from: 128 },
      { id: 'a', from: -64 },
      { id: 'b', from: -64 },
    ]);
  });

  it('leaves rows that stayed, and rows that are new, alone', () => {
    const before = tops([
      ['a', 0],
      ['b', 64],
    ]);
    const after = tops([
      ['a', 0],
      ['b', 64],
      ['n', 128],
    ]);
    expect(flipMoves(before, after)).toEqual([]);
  });

  it('does nothing when the list changed rather than moved (another tab or filter)', () => {
    const before = tops([
      ['a', 0],
      ['b', 64],
      ['c', 128],
      ['d', 192],
    ]);
    const after = tops([
      ['x', 0],
      ['y', 64],
      ['a', 128],
    ]);
    expect(flipMoves(before, after)).toEqual([]);
  });
});
