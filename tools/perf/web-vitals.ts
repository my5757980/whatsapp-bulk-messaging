/// <reference lib="dom" />
/**
 * Web vitals on the production build (feature 012, T005, SC-005, research R12).
 *
 * It starts the sample-data API (tools/demo-api) and `next start` on an existing production build,
 * then loads sign-in, home, campaigns, live chat and the phone chats on a phone-sized Chromium with
 * 4× CPU slowdown and fast 4G. On each page it measures:
 * - LCP: when the main content shows (budget 2.5 s);
 * - INP: how long a tap takes to answer (budget 200 ms);
 * - CLS: how much the layout jumps (budget under 0.1).
 * Each page loads three times in a fresh browser profile; the median counts.
 *
 * The rewrite to the API is fixed when the app is built (next.config.ts), so the demo API listens on
 * the build's API_INTERNAL_URL port: 4000 unless the build was made with another one.
 *
 *   npm run build -w @wbm/web && npm run perf:web-vitals [-- --runs 3 --port 3100]
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { chromium, devices, type Browser, type BrowserContext, type Page } from '@playwright/test';

const BUDGET = { lcp: 2500, inp: 200, cls: 0.1 } as const;
/** Chrome DevTools' "Fast 4G" preset. */
const FAST_4G = { offline: false, latency: 60 * 2.75, downloadThroughput: ((9 * 1000 * 1000) / 8) * 0.9, uploadThroughput: ((1.5 * 1000 * 1000) / 8) * 0.9 };
const CPU_SLOWDOWN = 4;
const PHONE = devices['Pixel 7'];

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const root = process.cwd();
const appDir = path.resolve(arg('app') ?? 'apps/web');
const port = Number(arg('port') ?? 3100);
const apiPort = Number(process.env.DEMO_API_PORT ?? 4000);
const runs = Number(arg('runs') ?? 3);
const origin = `http://localhost:${port}`;

interface PageCheck {
  name: string;
  path: string;
  signedIn: boolean;
  /** The tap measured for INP. */
  interact: (page: Page) => Promise<void>;
}

/** Taps the screen's heading: no handler runs, so the time is the main thread's own delay plus the next paint. */
async function tapHeading(page: Page): Promise<void> {
  await page.locator('h1').first().tap({ timeout: 5_000 });
}

/** Opens and closes the screen search in the top bar. */
async function openSearch(page: Page): Promise<void> {
  const search = page.getByRole('button', { name: 'Search screens' });
  if (await search.isVisible()) {
    await search.tap();
    await page.waitForTimeout(400);
    await page.keyboard.press('Escape');
  } else {
    await tapHeading(page);
  }
}

const CHECKS: PageCheck[] = [
  {
    name: 'sign-in',
    path: '/login',
    signedIn: false,
    interact: async (page) => {
      await page.getByLabel('Email').tap();
      await page.keyboard.type('a');
    },
  },
  { name: 'home', path: '/', signedIn: true, interact: openSearch },
  { name: 'campaigns', path: '/campaigns', signedIn: true, interact: openSearch },
  { name: 'live chat', path: '/inbox', signedIn: true, interact: openSearch },
  { name: 'phone chats', path: '/m/chats', signedIn: true, interact: tapHeading },
];

/** Collects the three measures in the page from the first byte (installed before any script runs). */
function installObservers(): void {
  type Shift = PerformanceEntry & { value: number; hadRecentInput: boolean };
  type EventEntry = PerformanceEntry & { interactionId?: number; duration: number };
  const store = { lcp: 0, cls: 0, inp: 0 };
  (window as unknown as { __vitals: typeof store }).__vitals = store;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) store.lcp = entry.startTime;
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  let windowSum = 0;
  let windowStart = 0;
  let last = 0;
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as Shift[]) {
      if (entry.hadRecentInput) continue;
      if (entry.startTime - last > 1000 || entry.startTime - windowStart > 5000) {
        windowSum = 0;
        windowStart = entry.startTime;
      }
      windowSum += entry.value;
      last = entry.startTime;
      store.cls = Math.max(store.cls, windowSum);
    }
  }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as EventEntry[]) {
      if (entry.interactionId) store.inp = Math.max(store.inp, entry.duration);
    }
  }).observe({ type: 'event', buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
}

function start(name: string, command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = {}): ChildProcess {
  const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32' });
  child.stdout?.on('data', (d: Buffer) => process.env.VITALS_VERBOSE && process.stdout.write(`[${name}] ${d}`));
  child.stderr?.on('data', (d: Buffer) => process.stderr.write(`[${name}] ${d}`));
  return child;
}

function stop(child: ChildProcess | undefined): void {
  if (!child?.pid || child.exitCode !== null) return;
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/T', '/F']);
  else process.kill(-child.pid, 'SIGTERM');
}

async function waitFor(url: string, timeoutMs: number): Promise<void> {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const res = await fetch(url, { redirect: 'manual' });
      if (res.status < 500) return;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${url} did not answer within ${timeoutMs / 1000} s`);
}

async function throttle(context: BrowserContext, page: Page): Promise<void> {
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', FAST_4G);
}

async function signIn(browser: Browser): Promise<Awaited<ReturnType<BrowserContext['storageState']>>> {
  const context = await browser.newContext({ ...PHONE });
  const page = await context.newPage();
  await page.goto(`${origin}/login`);
  await page.getByLabel('Email').fill('admin@company.test');
  await page.getByLabel('Password').fill('demo-password-123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 30_000 });
  const state = await context.storageState();
  await context.close();
  return state;
}

async function measure(browser: Browser, check: PageCheck, state: Awaited<ReturnType<typeof signIn>>): Promise<{ lcp: number; inp: number; cls: number }> {
  const context = await browser.newContext({ ...PHONE, ...(check.signedIn ? { storageState: state } : {}) });
  await context.addInitScript(installObservers);
  const page = await context.newPage();
  await throttle(context, page);
  await page.goto(`${origin}${check.path}`, { waitUntil: 'load', timeout: 60_000 });
  await page.waitForFunction(() => !document.querySelector('[data-skeleton], [aria-busy="true"]'), undefined, { timeout: 30_000 }).catch(() => undefined);
  await page.waitForTimeout(1_500);
  await check.interact(page).catch((error: Error) => console.warn(`  ${check.name}: tap failed (${error.message.split('\n')[0]})`));
  await page.waitForTimeout(1_000);
  const result = await page.evaluate(() => (window as unknown as { __vitals: { lcp: number; inp: number; cls: number } }).__vitals);
  await context.close();
  return result;
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]!;

async function main(): Promise<void> {
  if (!existsSync(path.join(appDir, '.next', 'BUILD_ID'))) throw new Error(`no production build in ${appDir}: run "npm run build -w @wbm/web" first`);
  const tsx = createRequire(path.join(root, 'package.json')).resolve('tsx/cli');
  const next = createRequire(path.join(appDir, 'package.json')).resolve('next/dist/bin/next');
  let api: ChildProcess | undefined;
  let web: ChildProcess | undefined;
  let browser: Browser | undefined;
  try {
    api = start('demo-api', process.execPath, [tsx, 'tools/demo-api/server.ts'], root, { DEMO_API_PORT: String(apiPort) });
    await waitFor(`http://localhost:${apiPort}/health`, 30_000);
    web = start('web', process.execPath, [next, 'start', '-p', String(port)], appDir, { NODE_ENV: 'production' });
    await waitFor(`${origin}/login`, 60_000);

    browser = await chromium.launch();
    const state = await signIn(browser);
    const failures: string[] = [];
    const summary: string[] = [];
    console.log(`Web vitals on a phone, ${CPU_SLOWDOWN}× CPU slowdown, fast 4G, median of ${runs} loads\n`);
    console.log(['page'.padEnd(14), 'LCP'.padStart(9), 'INP'.padStart(8), 'CLS'.padStart(7)].join(' '));
    for (const check of CHECKS) {
      const samples: Array<{ lcp: number; inp: number; cls: number }> = [];
      for (let i = 0; i < runs; i++) samples.push(await measure(browser, check, state));
      const lcp = median(samples.map((s) => s.lcp));
      const inp = median(samples.map((s) => s.inp));
      const cls = median(samples.map((s) => s.cls));
      const over = [lcp > BUDGET.lcp && 'LCP', inp > BUDGET.inp && 'INP', cls >= BUDGET.cls && 'CLS'].filter(Boolean) as string[];
      if (over.length) failures.push(`${check.name}: ${over.join(', ')}`);
      summary.push(`${check.name}: LCP ${Math.round(lcp)} ms, INP ${Math.round(inp)} ms, CLS ${cls.toFixed(3)}${over.length ? ` (over: ${over.join(', ')})` : ''}`);
      console.log(
        [check.name.padEnd(14), `${Math.round(lcp)} ms`.padStart(9), `${Math.round(inp)} ms`.padStart(8), cls.toFixed(3).padStart(7), over.length ? `OVER: ${over.join(', ')}` : ''].join(' '),
      );
    }
    console.log(`\nBudgets: LCP ≤ ${BUDGET.lcp} ms, INP ≤ ${BUDGET.inp} ms, CLS < ${BUDGET.cls}`);
    // In GitHub Actions the numbers also go to the run's annotations, readable without the raw log.
    if (process.env.GITHUB_ACTIONS) console.log(`::${failures.length ? 'error' : 'notice'} title=Web vitals on a throttled phone::${summary.join('%0A')}`);
    if (failures.length) {
      console.error(`Over budget: ${failures.join('; ')}`);
      process.exitCode = 1;
    }
  } finally {
    await browser?.close();
    stop(web);
    stop(api);
  }
}

main().catch((error: unknown) => {
  if (process.env.GITHUB_ACTIONS) console.log(`::error title=Web vitals could not run::${error instanceof Error ? error.message.split('\n')[0] : String(error)}`);
  console.error(error);
  process.exitCode = 1;
});
