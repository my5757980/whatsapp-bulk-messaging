import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CountUp } from '../src/components/motion/count-up';
import { Reveal } from '../src/components/motion/reveal';
import { STAGGER_CLASS, staggerDelay, staggerStyle } from '../src/lib/design/motion';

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
  });
});
