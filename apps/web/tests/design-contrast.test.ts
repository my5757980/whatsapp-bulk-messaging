// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// T009 (feature 012, research R1, contracts/design-guide.md §1, §6): every text/background pair of the
// Lagoon & Ink tokens meets WCAG 2.2 AA. The tokens are read from globals.css, so the check follows the
// real values. Text needs 4.5:1; input borders and the focus ring need 3:1 against the surfaces.
const CSS = readFileSync(fileURLToPath(new URL('../src/app/globals.css', import.meta.url)), 'utf8');

function tokens(): Map<string, [number, number, number]> {
  const root = CSS.slice(CSS.indexOf(':root {'), CSS.indexOf('}', CSS.indexOf(':root {')));
  const found = new Map<string, [number, number, number]>();
  for (const match of root.matchAll(/--([a-z0-9-]+):\s*oklch\(([\d.]+)\s+([\d.]+)\s+([\d.]+)\)/g)) {
    found.set(match[1]!, [Number(match[2]), Number(match[3]), Number(match[4])]);
  }
  return found;
}

/** OKLCH → linear sRGB (Björn Ottosson's OKLab matrices), clamped to the sRGB gamut. */
function linearSrgb([L, C, h]: [number, number, number]): [number, number, number] {
  const rad = (h * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return [
    clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

function luminance(color: [number, number, number]): number {
  const [r, g, b] = linearSrgb(color);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: [number, number, number], b: [number, number, number]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const TEXT = 4.5;
const UI = 3;
/** [foreground token, background token, minimum ratio] — every pairing the components use. */
const PAIRS: Array<[string, string, number]> = [
  // The WhatsApp message preview's button text on its bubble, and ink on paper (QR codes, posters).
  ['wa-link', 'wa-bubble', TEXT],
  ['ink', 'paper', TEXT],
  ['foreground', 'background', TEXT],
  ['foreground', 'card', TEXT],
  ['foreground', 'muted', TEXT],
  ['card-foreground', 'card', TEXT],
  ['popover-foreground', 'popover', TEXT],
  ['muted-foreground', 'background', TEXT],
  ['muted-foreground', 'card', TEXT],
  ['muted-foreground', 'muted', TEXT],
  ['primary-foreground', 'primary', TEXT],
  ['primary', 'card', TEXT],
  ['primary', 'background', TEXT],
  ['primary-soft-foreground', 'primary-soft', TEXT],
  ['secondary-foreground', 'secondary', TEXT],
  ['accent-foreground', 'accent', TEXT],
  ['coral-soft-foreground', 'coral-soft', TEXT],
  ['foreground', 'coral', TEXT],
  ['ai-foreground', 'ai', TEXT],
  ['ai', 'card', TEXT],
  ['ai-soft-foreground', 'ai-soft', TEXT],
  ['destructive-foreground', 'destructive', TEXT],
  ['destructive', 'card', TEXT],
  ['danger-soft-foreground', 'danger-soft', TEXT],
  ['success-foreground', 'success', TEXT],
  ['success', 'card', TEXT],
  ['success-soft-foreground', 'success-soft', TEXT],
  ['warning-foreground', 'warning', TEXT],
  ['warning-text', 'card', TEXT],
  ['warning-text', 'warning-soft', TEXT],
  ['info-foreground', 'info', TEXT],
  ['info', 'card', TEXT],
  ['info-soft-foreground', 'info-soft', TEXT],
  ['ink-foreground', 'ink', TEXT],
  ['ink-muted', 'ink', TEXT],
  ['ink-foreground', 'ink-hover', TEXT],
  ['ink-foreground', 'ink-active', TEXT],
  ['input', 'card', UI],
  ['input', 'background', UI],
  ['ring', 'card', UI],
  ['ring', 'background', UI],
  // Feature 013 (Relay, DESIGN.md): mist surfaces, marigold for anything waiting on a person, read-receipt
  // blue, and the menu's active marker and muted labels on the ink frame.
  ['mist-foreground', 'mist', TEXT],
  ['foreground', 'mist', TEXT],
  ['muted-foreground', 'mist', TEXT],
  ['marigold-foreground', 'marigold', TEXT],
  ['marigold-soft-foreground', 'marigold-soft', TEXT],
  ['read-foreground', 'read', TEXT],
  ['read', 'card', TEXT],
  ['read-soft-foreground', 'read-soft', TEXT],
  ['ink-muted', 'ink-hover', TEXT],
  ['primary-bright', 'ink', UI],
];

describe('Relay contrast (WCAG 2.2 AA)', () => {
  const values = tokens();

  it('reads every token the pairs use from globals.css', () => {
    const missing = [...new Set(PAIRS.flatMap(([fg, bg]) => [fg, bg]))].filter((name) => !values.has(name));
    expect(missing).toEqual([]);
  });

  it.each(PAIRS)('%s on %s is at least %d:1', (fg, bg, min) => {
    const ratio = contrast(values.get(fg)!, values.get(bg)!);
    expect(ratio, `${fg} on ${bg} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(min);
  });

  it('matches a known pair from the WCAG definition (black on white is 21:1)', () => {
    expect(contrast([0, 0, 0], [1, 0, 0])).toBeCloseTo(21, 0);
  });
});
