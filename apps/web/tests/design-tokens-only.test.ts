import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// T049 (feature 012, FR-012, SC-009): colours come from the Lagoon & Ink tokens only. Outside globals.css
// (where the tokens live), the illustrations (which use token classes and their own drawing values) and
// the generated app icon, the source may not use raw colour values or Tailwind's palette classes.
const SRC = path.join(__dirname, '..', 'src');
const ALLOWED = [
  path.join('app', 'globals.css'),
  path.join('components', 'illustrations'),
  path.join('app', 'app-icon'),
  // The palette of fixed brand values for places that cannot read CSS (icons, the web manifest).
  path.join('lib', 'design', 'palette.ts'),
];

/** Tailwind palette colours (bg-green-600, text-slate-500/80, ring-sky-300 …). */
const PALETTE = /\b(?:bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|divide|placeholder|caret|accent|shadow)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950)\b/;
/** Raw colour values: #rgb / #rrggbb(aa), rgb(), hsl(), oklch(). */
const RAW = /#[0-9a-f]{3,8}\b(?![0-9a-z-])|\brgba?\(|\bhsla?\(|\boklch\(/i;
/** Tailwind's absolute black and white classes. */
const ABSOLUTE = /\b(?:bg|text|border|fill|stroke)-(?:white|black)\b/;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? files(full) : /\.(tsx?|css)$/.test(name) ? [full] : [];
  });
}

function offenders(): string[] {
  const out: string[] = [];
  for (const file of files(SRC)) {
    const rel = path.relative(SRC, file);
    if (ALLOWED.some((a) => rel === a || rel.startsWith(a + path.sep))) continue;
    const lines = readFileSync(file, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
        // A colour that is data rather than styling is marked by a "tokens-ok: why" comment on the line above.
        if (lines[i - 1]?.includes('tokens-ok:')) return;
        // Comments may name colours; only code counts.
        const code = line.replace(/\/\/.*$/, '').replace(/\/\*.*?\*\//g, '');
        if (PALETTE.test(code) || RAW.test(code) || ABSOLUTE.test(code)) out.push(`${rel.replace(/\\/g, '/')}:${i + 1}: ${code.trim().slice(0, 120)}`);
      });
  }
  return out;
}

describe('design tokens only', () => {
  it('uses no raw colours or palette classes outside the tokens', () => {
    expect(offenders()).toEqual([]);
  });
});
