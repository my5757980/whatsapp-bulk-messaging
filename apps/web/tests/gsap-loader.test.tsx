import { render, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { useGsapMoment as UseGsapMoment } from '../src/lib/motion/gsap';

// T008 (feature 013, FR-007, DESIGN.md "Motion"): GSAP loads lazily and only animates when motion is welcome.
// The page already shows its final state; GSAP only animates *from* it, so with reduced motion, or when GSAP
// cannot load, nothing is hidden or moved, and every animation is reverted when the component goes away.

const revert = vi.fn();
const add = vi.fn((_query: string, handler: () => void) => handler());
const gsapMock = { matchMedia: vi.fn(() => ({ add, revert })) };

function reducedMotion(reduce: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: reduce === query.includes('reduce'), media: query, addEventListener() {}, removeEventListener() {} }));
  window.matchMedia = globalThis.matchMedia;
}

async function loadModule() {
  return import('../src/lib/motion/gsap');
}

beforeEach(() => {
  vi.resetModules();
  revert.mockClear();
  add.mockClear();
  gsapMock.matchMedia.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.doUnmock('gsap');
});

function Moment({ build, useMoment }: { build: (gsap: unknown, root: HTMLElement) => void; useMoment: typeof UseGsapMoment }) {
  const ref = useRef<HTMLDivElement>(null);
  useMoment(ref, build);
  return (
    <div ref={ref} data-testid="moment">
      Final state
    </div>
  );
}

describe('useGsapMoment', () => {
  it('animates inside a no-preference media query, scoped to the component, and reverts on unmount', async () => {
    reducedMotion(false);
    vi.doMock('gsap', () => ({ gsap: gsapMock }));
    const { useGsapMoment, MOTION_OK } = await loadModule();
    const build = vi.fn();
    const { getByTestId, unmount } = render(<Moment build={build} useMoment={useGsapMoment} />);
    await waitFor(() => expect(build).toHaveBeenCalledTimes(1));
    expect(add).toHaveBeenCalledWith(MOTION_OK, expect.any(Function), getByTestId('moment'));
    expect(build).toHaveBeenCalledWith(gsapMock, getByTestId('moment'));
    unmount();
    expect(revert).toHaveBeenCalledTimes(1);
  });

  it('never loads GSAP when the member prefers reduced motion', async () => {
    reducedMotion(true);
    const factory = vi.fn(() => ({ gsap: gsapMock }));
    vi.doMock('gsap', factory);
    const { useGsapMoment } = await loadModule();
    const build = vi.fn();
    const { getByTestId } = render(<Moment build={build} useMoment={useGsapMoment} />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(factory).not.toHaveBeenCalled();
    expect(build).not.toHaveBeenCalled();
    expect(getByTestId('moment')).toHaveTextContent('Final state');
  });

  it('leaves the final state on screen when GSAP cannot load', async () => {
    reducedMotion(false);
    vi.doMock('gsap', () => {
      throw new Error('offline');
    });
    const { useGsapMoment } = await loadModule();
    const build = vi.fn();
    const { getByTestId, unmount } = render(<Moment build={build} useMoment={useGsapMoment} />);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(build).not.toHaveBeenCalled();
    expect(getByTestId('moment')).toHaveTextContent('Final state');
    expect(getByTestId('moment').getAttribute('style')).toBeNull();
    unmount();
  });
});

describe('loadGsap', () => {
  it('imports GSAP once, however many moments ask for it', async () => {
    reducedMotion(false);
    const factory = vi.fn(() => ({ gsap: gsapMock }));
    vi.doMock('gsap', factory);
    const { loadGsap } = await loadModule();
    const [a, b] = await Promise.all([loadGsap(), loadGsap()]);
    expect(a).toBe(gsapMock);
    expect(b).toBe(gsapMock);
    expect(factory).toHaveBeenCalledTimes(1);
  });
});
