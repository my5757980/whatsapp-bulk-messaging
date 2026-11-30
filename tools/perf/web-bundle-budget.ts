/**
 * First-load JS budget per route (feature 012, T004, research R12, FR-034).
 *
 * It compares two production builds of the web app (`next build` with Turbopack writes
 * `.next/diagnostics/route-bundle-stats.json`): main, the base, and this branch, the head. It gzips
 * each route's first-load chunks and fails when a route grew by more than 25 KB gzip.
 * The home page has its own entry: on main "/" only sent members on to /campaigns, so the new home
 * page is held to the old landing page's size (base "/campaigns") plus the same 25 KB.
 *
 *   npm run perf:web-bundle -- --base ../main/apps/web [--head apps/web] [--budget-kb 25]
 *   npm run perf:web-bundle -- --baseline tools/perf/web-bundle-baseline.json
 *   npm run perf:web-bundle -- --head apps/web --write-baseline tools/perf/web-bundle-baseline.json
 */
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

interface RouteStat {
  route: string;
  firstLoadUncompressedJsBytes: number;
  firstLoadChunkPaths: string[];
}

type Sizes = Record<string, number>;

const HOME = '/';
const OLD_LANDING = '/campaigns';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

/** Gzipped first-load JS per route of one build (the app folder that holds `.next`). */
function measure(appDir: string): Sizes {
  const statsFile = path.join(appDir, '.next', 'diagnostics', 'route-bundle-stats.json');
  if (!existsSync(statsFile)) {
    throw new Error(`${statsFile} is missing: run "next build" (Turbopack) in ${appDir} first`);
  }
  const rows = JSON.parse(readFileSync(statsFile, 'utf8')) as RouteStat[];
  const cache = new Map<string, number>();
  const sizes: Sizes = {};
  for (const row of rows) {
    let total = 0;
    for (const chunk of row.firstLoadChunkPaths) {
      const file = path.join(appDir, chunk);
      let size = cache.get(file);
      if (size === undefined) {
        size = existsSync(file) ? gzipSync(readFileSync(file), { level: 9 }).length : 0;
        cache.set(file, size);
      }
      total += size;
    }
    sizes[row.route] = total;
  }
  return sizes;
}

const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;
const signedKb = (bytes: number) => `${bytes >= 0 ? '+' : '−'}${kb(Math.abs(bytes))}`;

/** Libraries whose names show up in their chunks: hints for "what is this chunk". */
const LIBRARY_HINTS = ['motion', 'framer', 'radix', 'tooltip', 'popover', 'popper', 'floating', 'cmdk', 'lucide', 'recharts', 'zod', 'tanstack', 'cva', 'tailwind-merge', 'clsx'];

/** The gzipped chunks a route loads in the head build but not in the base build, largest first, with hints. */
function newChunks(baseDir: string, headDir: string, route: string): string[] {
  const read = (dir: string) => (JSON.parse(readFileSync(path.join(dir, '.next', 'diagnostics', 'route-bundle-stats.json'), 'utf8')) as RouteStat[]).find((r) => r.route === route);
  const base = read(baseDir);
  const head = read(headDir);
  if (!head) return [];
  const baseNames = new Set((base?.firstLoadChunkPaths ?? []).map((p) => path.basename(p)));
  return head.firstLoadChunkPaths
    .filter((p) => !baseNames.has(path.basename(p)))
    .map((p) => {
      const file = path.join(headDir, p);
      const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
      const hints = LIBRARY_HINTS.filter((h) => text.includes(h));
      return { name: path.basename(p), size: gzipSync(text, { level: 9 }).length, hints };
    })
    .sort((a, b) => b.size - a.size)
    .map((c) => `${c.name} ${kb(c.size)}${c.hints.length ? ` [${c.hints.join(', ')}]` : ''}`);
}

function main(): void {
  const headDir = path.resolve(arg('head') ?? 'apps/web');
  const budget = Number(arg('budget-kb') ?? 25) * 1024;
  const head = measure(headDir);

  const writeTo = arg('write-baseline');
  if (writeTo) {
    writeFileSync(writeTo, `${JSON.stringify(head, null, 2)}\n`);
    console.log(`wrote ${Object.keys(head).length} routes to ${writeTo}`);
    return;
  }

  const baseDir = arg('base');
  const baselineFile = arg('baseline');
  if (!baseDir && !baselineFile) throw new Error('pass --base <main app folder> or --baseline <json file>');
  const base: Sizes = baseDir ? measure(path.resolve(baseDir)) : (JSON.parse(readFileSync(baselineFile!, 'utf8')) as Sizes);

  const rows: Array<{ route: string; base: number | null; head: number; growth: number | null; over: boolean; note: string }> = [];
  for (const [route, size] of Object.entries(head)) {
    let compareWith = route;
    let note = '';
    if (route === HOME && base[OLD_LANDING] !== undefined) {
      compareWith = OLD_LANDING;
      note = `held to main's ${OLD_LANDING}`;
    }
    const before = base[compareWith];
    if (before === undefined) {
      rows.push({ route, base: null, head: size, growth: null, over: false, note: 'new route' });
      continue;
    }
    const growth = size - before;
    rows.push({ route, base: before, head: size, growth, over: growth > budget, note });
  }
  rows.sort((a, b) => (b.growth ?? -Infinity) - (a.growth ?? -Infinity));

  console.log(`First-load JS (gzip) per route, budget ${signedKb(budget)} over main\n`);
  console.log(['route'.padEnd(48), 'main'.padStart(10), 'branch'.padStart(10), 'growth'.padStart(10), ''].join(' '));
  for (const r of rows) {
    console.log(
      [
        r.route.padEnd(48),
        (r.base === null ? '–' : kb(r.base)).padStart(10),
        kb(r.head).padStart(10),
        (r.growth === null ? '–' : signedKb(r.growth)).padStart(10),
        `${r.over ? 'OVER BUDGET ' : ''}${r.note}`,
      ].join(' '),
    );
  }
  const over = rows.filter((r) => r.over);
  const line = (r: (typeof rows)[number]) =>
    `${r.route}: ${r.base === null ? 'new' : kb(r.base)} → ${kb(r.head)}${r.growth === null ? '' : ` (${signedKb(r.growth)})`}${r.note ? `, ${r.note}` : ''}`;
  // In GitHub Actions the numbers also go to the run's annotations, readable without the raw log.
  // Which chunks are new on the routes that grew most (only with a base build to compare against).
  // The two that grew most, plus a plain dashboard page and the sign-in page, when they grew.
  const watched = new Set([...rows.slice(0, 2).map((r) => r.route), '/settings/audit', '/login']);
  const explain = baseDir ? rows.filter((r) => watched.has(r.route) && (r.growth ?? 0) > 1024) : [];
  for (const r of explain) {
    const chunks = newChunks(path.resolve(baseDir!), headDir, r.route);
    console.log(`\nNew or changed chunks on ${r.route}:\n  ${chunks.join('\n  ') || '(none)'}`);
    if (process.env.GITHUB_ACTIONS) console.log(`::notice title=New or changed chunks on ${r.route}::${chunks.slice(0, 15).join('%0A') || '(none)'}`);
  }
  if (process.env.GITHUB_ACTIONS) {
    console.log(`::notice title=First-load JS, largest growth::${rows.slice(0, 12).map(line).join('%0A')}`);
    for (const r of over.slice(0, 10)) console.log(`::error title=Over the ${kb(budget)} budget::${line(r)}`);
  }
  if (over.length > 0) {
    console.error(`\n${over.length} route(s) grew by more than ${kb(budget)}: ${over.map((r) => r.route).join(', ')}`);
    process.exitCode = 1;
  } else {
    console.log(`\nEvery route is within ${kb(budget)} of main.`);
  }
}

try {
  main();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  if (process.env.GITHUB_ACTIONS) console.log(`::error title=Bundle budget could not run::${message}`);
  console.error(message);
  process.exitCode = 1;
}
