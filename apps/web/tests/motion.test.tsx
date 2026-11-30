import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CountUp } from '../src/components/motion/count-up';
import { LiveHighlight } from '../src/components/motion/live-highlight';
import { Reveal } from '../src/components/motion/reveal';
import { HIGHLIGHT_MS, STAGGER_CLASS, staggerDelay, staggerStyle } from '../src/lib/design/motion';

// T056 (feature 012, US3, FR-018-FR-020): the motion rules.

function reducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce && query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {} }));
  window.matchMedia = globalThis.matchMedia;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('staggered entrances', () => {
  it('delays only the first 8 items, 40 ms apart', () => {
    expect([0, 1, 2, 7, 8].map(staggerDelay)).toEqual([0, 0.04, 0.08, expect.closeTo(0.28), expect.closeTo(0.32)]);
    expect(staggerDelay(9)).toBeCloseTo(0.32);
    expect(staggerDelay(200)).toBeCloseTo(0.32);
    expect(staggerDelay(-3)).toBe(0);
  });

  it('is a CSS animation that only runs when motion is welcome', () => {
    expect(STAGGER_CLASS).toContain('motion-safe:');
    expect(staggerStyle(3)).toEqual({ animationDelay: `${0.12}s` });
  });
});

describe('CountUp', () => {
  it('shows the final value at once with reduced motion', () => {
    reducedMotion(true);
    vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
    render(<CountUp value={1234} />);
    expect(screen.getByText((1234).toLocaleString())).toBeInTheDocument();
  });

  it('shows the final value when the browser cannot watch visibility', () => {
    reducedMotion(false);
    render(<CountUp value={56} />);
    expect(screen.getByText('56')).toBeInTheDocument();
  });
});

describe('Reveal', () => {
  it('shows its children without IntersectionObserver', () => {
    render(
      <Reveal>
        <p>Summary</p>
      </Reveal>,
    );
    expect(screen.getByText('Summary')).toBeInTheDocument();
    expect(screen.getByText('Summary').parentElement).toHaveAttribute('data-reveal', 'in');
  });

  it('waits for the section to come into view, then shows it once', () => {
    let seen: ((entries: Array<{ isIntersecting: boolean }>) => void) | undefined;
    const disconnect = vi.fn();
    vi.stubGlobal('IntersectionObserver', class { constructor(callback: typeof seen) { seen = callback; } observe() {} disconnect = disconnect; });
    render(
      <Reveal>
        <p>Later</p>
      </Reveal>,
    );
    const section = screen.getByText('Later').parentElement!;
    expect(section).toHaveAttribute('data-reveal', 'waiting');
    expect(section.className).toContain('motion-safe:opacity-0');
    act(() => seen?.([{ isIntersecting: true }]));
    expect(section).toHaveAttribute('data-reveal', 'in');
    expect(section.className).not.toContain('opacity-0');
    expect(disconnect).toHaveBeenCalled();
  });
});

// T061: live updates get a wash that never moves anything.
describe('LiveHighlight', () => {
  const wash = (container: HTMLElement) => container.querySelectorAll('[data-live-highlight]');

  it('stays away on the first render and washes when the value changes', () => {
    const { container, rerender } = render(<LiveHighlight watch={3} />);
    expect(wash(container)).toHaveLength(0);
    rerender(<LiveHighlight watch={3} />);
    expect(wash(container)).toHaveLength(0);
    rerender(<LiveHighlight watch={4} />);
    expect(wash(container)).toHaveLength(1);
    expect(wash(container)[0]!.className).toContain('absolute');
    expect(wash(container)[0]!.className).toContain('motion-safe:animate-highlight');
  });

  it('removes the wash once it has run and starts a new one on the next change', () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<LiveHighlight watch="a" />);
    rerender(<LiveHighlight watch="b" />);
    act(() => vi.advanceTimersByTime(HIGHLIGHT_MS - 100));
    expect(wash(container)).toHaveLength(1);
    act(() => vi.advanceTimersByTime(200));
    expect(wash(container)).toHaveLength(0);
    rerender(<LiveHighlight watch="c" />);
    expect(wash(container)).toHaveLength(1);
    vi.useRealTimers();
  });
});
