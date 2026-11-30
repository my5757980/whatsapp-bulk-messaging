// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PALETTE, PALETTE_TOKENS } from '../src/lib/design/palette';

// Feature 012 (research R1): the hex mirror of the tokens (for the manifest, icons and link pages)
// stays in step with the OKLCH values in globals.css, within one step of rounding per channel.
const CSS = readFileSync(fileURLToPath(new URL('../src/app/globals.css', import.meta.url)), 'utf8');

function oklch(name: string): [number, number, number] {
  const match = new RegExp(`--${name}:\\s*oklch\\(([\\d.]+)\\s+([\\d.]+)\\s+([\\d.]+)\\)`).exec(CSS);
  if (!match) throw new Error(`token --${name} is not an oklch() value`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function toSrgb8([L, C, h]: [number, number, number]): number[] {
  const rad = (h * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.min(1, Math.max(0, v)));
  return linear.map((v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
}

describe('palette mirror', () => {
  it.each(Object.entries(PALETTE))('%s matches its token', (key, hex) => {
    const expected = toSrgb8(oklch(PALETTE_TOKENS[key as keyof typeof PALETTE]));
    const actual = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
    actual.forEach((channel, i) => expect(Math.abs(channel - expected[i]!), `${key} channel ${i}`).toBeLessThanOrEqual(1));
  });
});
