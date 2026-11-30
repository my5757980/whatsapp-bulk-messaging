import { appendFileSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { signInAsAdmin } from './growth-helpers';
import { AXE_WIDTHS, PHONE_WIDTHS, SCREENS, SHOT_WIDTHS, TOUCH_WIDTHS, WIDTHS, type Screen } from './screens-inventory';

// T012 (feature 012, SC-001–SC-004, SC-006, research R12): every screen of the inventory, at every width
// of the spec. It runs after the `chromium` and `phone` projects, so their data fills the screens.
// - Page: no sideways scrolling, nothing past the right edge outside a scroll box, touch areas of
//   44 px at 360 and 768 px, no serious or critical axe issue at 390 and 1280 px, the layout pattern
//   marked on the page, and no "Loading…" text. Strict for redesigned screens (`ready`), reported
//   for the others so CI lists what is left.
// - Shell: the menu and the top bar never overflow, on every screen (strict from the start).
// - Screenshots at 390, 1280 and 1920 px go to apps/web/screens/ for the product owner.
const SHOTS = path.join(process.cwd(), 'screens');
// What the screens not yet marked ready still have, one JSON line each; e2e/screens-report.mjs turns it
// into annotations on the CI run (T087).
const PROBLEMS = path.join(SHOTS, 'problems.ndjson');
// The admin's signed-in state stays out of the uploaded screenshots folder.
const AUTH = path.join(os.tmpdir(), 'wbm-screens-auth.json');

test.beforeAll(async ({ browser }) => {
  mkdirSync(SHOTS, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await signInAsAdmin(page);
  await context.storageState({ path: AUTH });
  await context.close();
});

const slug = (value: string) => value.replace(/^https?:\/\/[^/]+/, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'root';

async function contextFor(browser: Browser, screen: Screen): Promise<BrowserContext> {
  return browser.newContext({ viewport: { width: 1280, height: 900 }, ...(screen.signedOut ? {} : { storageState: AUTH }) });
}

/** The URL to check, or null when the data it needs does not exist (the screen is then skipped). */
async function resolve(page: Page, browser: Browser, screen: Screen): Promise<string | null> {
  if (!screen.path.includes('[')) return screen.path;
  if (screen.special === 'invite') {
    const admin = await (await browser.newContext({ storageState: AUTH, viewport: { width: 1280, height: 900 } })).newPage();
    await admin.goto('/settings/team');
    await admin.getByRole('button', { name: 'Invite member' }).click();
    await admin.getByLabel('E-mail').fill(`screens.${Date.now()}@company.test`);
    await admin.getByLabel('Role', { exact: true }).selectOption('AGENT');
    await admin.getByRole('button', { name: 'Create invitation' }).click();
    const link = await admin.getByLabel('Invitation link').inputValue();
    await admin.context().close();
    return link;
  }
  if (screen.special === 'phone-chat') {
    const res = await page.request.get('/api/inbox/conversations?view=live');
    const id = res.ok() ? ((await res.json()) as { items?: Array<{ id: string }> }).items?.[0]?.id : undefined;
    return id ? `/m/chats/${id}` : null;
  }
  if (!screen.from || !screen.link) return null;
  await page.goto(screen.from);
  await settle(page);
  const hrefs = await page.locator('a[href]').evaluateAll((links) => links.map((a) => a.getAttribute('href') ?? ''));
  for (const href of hrefs) {
    const match = href.split('?')[0]!.match(screen.link);
    if (match) return screen.build ? screen.build(match) : match[0];
  }
  return null;
}

/** Loaded, with no skeleton or busy region left (at most 15 s). */
async function settle(page: Page): Promise<void> {
  await page.waitForLoadState('load');
  await page
    .waitForFunction(() => !document.querySelector('[data-skeleton], [aria-busy="true"]'), undefined, { timeout: 15_000 })
    .catch(() => undefined);
  await page.waitForTimeout(300);
}

/** Overflow at the current width: the page, then elements past the right edge outside a scroll box. */
async function overflow(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const vw = window.innerWidth;
    const pageWidth = document.documentElement.scrollWidth;
    if (pageWidth > vw + 1) out.push(`page is ${pageWidth}px wide`);
    const scrolls = (el: Element) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) return true;
      }
      return false;
    };
    const name = (el: Element) =>
      `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.getAttribute('data-testid') ? `[${el.getAttribute('data-testid')}]` : ''}.${String(el.className).split(' ').slice(0, 2).join('.')}`;
    const past: Element[] = [];
    for (const el of Array.from(document.querySelectorAll('body *'))) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const s = getComputedStyle(el);
      if (s.visibility === 'hidden' || s.position === 'fixed') continue;
      if (r.right > vw + 1 && !scrolls(el)) past.push(el);
    }
    // The deepest ones: the element that is too wide, not every parent it widens.
    const causes = past.filter((el) => !past.some((other) => other !== el && el.contains(other)));
    for (const el of causes.slice(0, 6)) {
      const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
      out.push(`${name(el)} ends at ${Math.round(el.getBoundingClientRect().right)}px${text ? ` "${text}"` : ''}`);
    }
    return out;
  });
}

/** The menu and the top bar fit at the current width (strict on every screen). */
async function shellOverflow(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    for (const el of Array.from(document.querySelectorAll('header[data-print="hide"], aside[aria-label="Main menu"]'))) {
      const box = el as HTMLElement;
      if (box.offsetParent === null) continue;
      if (box.scrollWidth > box.clientWidth + 1) out.push(`${el.tagName.toLowerCase()} overflows by ${box.scrollWidth - box.clientWidth}px`);
    }
    return out;
  });
}

/** Interactive elements smaller than 44 × 44 px (inline links inside sentences are exempt, as in WCAG). */
async function smallTargets(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const selector = 'a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=link], [role=switch], [role=menuitem], [role=option]';
    for (const el of Array.from(document.querySelectorAll(selector))) {
      let target: Element = el;
      if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) target = el.closest('label') ?? el;
      const r = target.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      // Visually hidden controls (sr-only, 1 × 1) are not touched; their visible label or button is.
      if (r.width <= 1 && r.height <= 1) continue;
      if (getComputedStyle(target).visibility === 'hidden') continue;
      const sentence = el.tagName === 'A' ? el.closest('p, li, td') : null;
      if (sentence && (sentence.textContent ?? '').trim().length > (el.textContent ?? '').trim().length + 2) continue;
      if (r.width < 44 - 0.5 || r.height < 44 - 0.5) {
        const label = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30);
        out.push(`${el.tagName.toLowerCase()} "${label}" ${Math.round(r.width)}×${Math.round(r.height)}`);
        if (out.length >= 6) break;
      }
    }
    return out;
  });
}

async function axeIssues(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return result.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `axe ${v.id} (${v.impact}) ×${v.nodes.length}`);
}

for (const screen of SCREENS) {
  test(`${screen.path} works at every width`, async ({ browser }) => {
    test.setTimeout(120_000);
    const context = await contextFor(browser, screen);
    const page = await context.newPage();
    const url = await resolve(page, browser, screen);
    test.skip(url === null, `no data for ${screen.path} in this run`);

    await page.goto(url!);
    await settle(page);
    const problems: string[] = [];
    const shell: string[] = [];
    const widths = screen.pattern === 'phone' ? PHONE_WIDTHS : WIDTHS;
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(150);
      problems.push(...(await overflow(page)).map((p) => `${width}px: ${p}`));
      shell.push(...(await shellOverflow(page)).map((p) => `${width}px: ${p}`));
      if ((TOUCH_WIDTHS as readonly number[]).includes(width)) problems.push(...(await smallTargets(page)).map((p) => `${width}px touch: ${p}`));
      if ((AXE_WIDTHS as readonly number[]).includes(width)) problems.push(...(await axeIssues(page)).map((p) => `${width}px ${p}`));
      if ((SHOT_WIDTHS as readonly number[]).includes(width) && (screen.pattern !== 'phone' || width === 390)) {
        await page.screenshot({ path: path.join(SHOTS, `${slug(screen.path)}-${width}.png`), fullPage: true });
      }
    }
    if (screen.pattern !== 'public' && screen.pattern !== 'phone') {
      const marked = await page.locator('[data-pattern]').first().getAttribute('data-pattern').catch(() => null);
      if (marked !== screen.pattern) problems.push(`data-pattern is ${marked ?? 'missing'}, expected ${screen.pattern}`);
    }
    if ((await page.locator('body').innerText()).includes('Loading…')) problems.push('shows "Loading…"');

    // Every finding goes to the run's summary (GitHub shows only the first 10 failures of a step).
    if (problems.length > 0 || shell.length > 0) {
      appendFileSync(PROBLEMS, `${JSON.stringify({ path: screen.path, area: screen.area, pattern: screen.pattern, problems: [...shell, ...problems] })}\n`);
    }
    await context.close();
    expect(shell, 'the menu and top bar fit at every width').toEqual([]);
    if (screen.ready) {
      expect(problems).toEqual([]);
    } else if (problems.length > 0) {
      test.info().annotations.push({ type: 'not redesigned yet', description: `${problems.length} problems: ${problems.slice(0, 8).join(' | ')}` });
    }
  });
}
