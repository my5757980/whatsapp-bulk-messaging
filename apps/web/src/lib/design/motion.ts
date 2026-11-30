import type { CSSProperties } from 'react';

// Feature 012 (FR-018, FR-019, research R7): the motion timings, as plain values. Lists use CSS
// animations with these delays, so no list pays for an animation library on its first load (FR-034).

/** Staggered entrances: 40 ms apart; only the first 8 items wait, the rest come at once. */
export const STAGGER_STEP_S = 0.04;
export const STAGGER_MAX_ITEMS = 8;

/** The entrance delay, in seconds, of the item at `index`. */
export function staggerDelay(index: number): number {
  return Math.min(Math.max(index, 0), STAGGER_MAX_ITEMS) * STAGGER_STEP_S;
}

/**
 * A CSS staggered rise for list rows and cards: put STAGGER_CLASS on the item and this style. With reduced
 * motion the class does nothing (motion-safe) and the global reduced-motion rule stops animations anyway.
 */
export function staggerStyle(index: number): CSSProperties {
  return { animationDelay: `${staggerDelay(index)}s` };
}
export const STAGGER_CLASS = 'motion-safe:animate-rise';

/** A gentle 1.2 s colour wash on something that just changed live (new message, changed row, counter). */
export const HIGHLIGHT_CLASS = 'motion-safe:animate-highlight';

/** A script-driven movement's duration (a canvas pan or zoom): none when the member asked for reduced motion. */
export function motionMs(ms: number): number {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : ms;
}
/** How long the wash runs (globals.css --animate-highlight). */
export const HIGHLIGHT_MS = 1200;
