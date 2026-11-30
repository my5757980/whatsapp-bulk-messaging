import { describe, expect, it } from 'vitest';
import { patternFor } from '../src/lib/design/patterns';

// T048 (feature 012, data-model §3): each dashboard screen's layout pattern, set on <main> by the shell.
// Fixed paths win over the detail route next to them.
describe('patternFor', () => {
  it('gives lists, forms and wizards their pattern', () => {
    expect(patternFor('/campaigns')).toBe('L');
    expect(patternFor('/campaigns/new')).toBe('W');
    expect(patternFor('/settings/live-chat')).toBe('F');
    expect(patternFor('/inbox')).toBe('P');
    expect(patternFor('/flows/1f0e')).toBe('C');
  });

  it('tells fixed sub-pages from detail pages', () => {
    expect(patternFor('/ads/new')).toBe('W');
    expect(patternFor('/ads/connect')).toBe('W');
    expect(patternFor('/ads/7c1d')).toBe('D');
    expect(patternFor('/campaigns/9a/report')).toBe('D');
    expect(patternFor('/campaigns/chat-links/9a/poster')).toBe('X');
    expect(patternFor('/forms/2b/answers')).toBe('L');
    expect(patternFor('/forms/2b')).toBe('P');
    expect(patternFor('/numbers/guides/move-number')).toBe('G');
  });

  it('knows nothing of other paths', () => {
    expect(patternFor('/nowhere')).toBeUndefined();
    expect(patternFor('/campaigns/a/b/c')).toBeUndefined();
  });
});
