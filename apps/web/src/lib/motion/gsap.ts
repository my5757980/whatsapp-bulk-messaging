'use client';

import type { gsap as GsapCore } from 'gsap';
import { useEffect, type DependencyList, type RefObject } from 'react';

/**
 * GSAP for the few orchestrated moments of the app (feature 013, FR-007, DESIGN.md "Motion"): the home
 * band, the sign-in entrance, the campaign moment and the live chat list.
 *
 * - It is imported on demand, so it never adds to a route's first-load JavaScript (the web-perf budget).
 * - The page renders its final state first; GSAP only animates *from* offsets, so a slow or failed load,
 *   or reduced motion, shows the finished page and never hides anything.
 * - Every animation runs inside `gsap.matchMedia()` with the no-preference query, scoped to the
 *   component's root, and is reverted when the component goes away (GSAP's React guidance without the
 *   @gsap/react hook, whose static import would put GSAP in first-load JavaScript).
 */

/** The GSAP object; a type-only import, so nothing of GSAP is in this module's code. */
export type Gsap = typeof GsapCore;

export const MOTION_OK = '(prefers-reduced-motion: no-preference)';
const REDUCED = '(prefers-reduced-motion: reduce)';

let loading: Promise<Gsap> | null = null;
let loaded: Gsap | null = null;

/** GSAP, imported once however many moments ask for it. A failed import can be tried again later. */
export function loadGsap(): Promise<Gsap> {
  loading ??= import('gsap')
    .then((module) => (loaded = module.gsap))
    .catch((error: unknown) => {
      loading = null;
      throw error;
    });
  return loading;
}

/** GSAP if it has already arrived, for animations that must start in the same frame (FLIP). */
export function loadedGsap(): Gsap | null {
  return loaded;
}

/** True when the member asked the system for less motion (or the browser cannot tell). */
export function prefersReducedMotion(): boolean {
  return typeof window === 'undefined' || typeof window.matchMedia !== 'function' || window.matchMedia(REDUCED).matches;
}

/**
 * Runs `build(gsap, root)` once GSAP is loaded, inside `gsap.matchMedia()` with the no-preference query,
 * scoped to `scope`. Selector text inside `build` only matches elements of the component. Reverted on
 * unmount and before running again when `deps` change.
 */
export function useGsapMoment(scope: RefObject<HTMLElement | null>, build: (gsap: Gsap, root: HTMLElement) => void, deps: DependencyList = []): void {
  useEffect(() => {
    const root = scope.current;
    if (!root || prefersReducedMotion()) return;
    let cancelled = false;
    let revert: (() => void) | undefined;
    loadGsap()
      .then((gsap) => {
        if (cancelled || !root.isConnected) return;
        const mm = gsap.matchMedia();
        mm.add(MOTION_OK, () => build(gsap, root), root);
        revert = () => mm.revert();
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      revert?.();
    };
    // `build` is a fresh function on every render; `deps` says when the moment should run again.
  }, deps);
}
