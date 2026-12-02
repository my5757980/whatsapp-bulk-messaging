import { expect, test, type Page } from '@playwright/test';
import { connectMockNumber, mockInbound, PHONE, signInOnPhone } from './app-helpers';
import { csrfHeaders, signInAsAdmin } from './growth-helpers';

// T057 (feature 012, US3, FR-018-FR-021): motion that helps and never gets in the way.
// - a page change ends within 400 ms, and its overlay lets clicks through;
// - a skeleton gives way to the page with a layout shift under 0.1;
// - with reduced motion no transform animation runs and revealed elements stay put (sign-in, home, a
//   campaign, live chat, a flow and the phone app);
// - a new chat message is highlighted, and the timeline keeps the member's reading position.

type Timed = Window & { __pageChanges: number[]; __pageSettled: number[]; __shift: number };

/** Loaded: no skeleton or busy region left (as the screen check waits, at most 20 s). */
async function noSkeletons(page: Page): Promise<void> {
  await page
    .waitForFunction(() => !document.querySelector('[data-skeleton], [aria-busy="true"]'), undefined, { timeout: 20_000 })
    .catch(() => undefined);
  await page.waitForTimeout(200);
}

/** With reduced motion: nothing animates a transform, and what was revealed stays where it is. */
async function expectStill(page: Page, where: string): Promise<void> {
  await page.waitForLoadState('load');
  await noSkeletons(page);
  const moving = await page.evaluate(() =>
    document.getAnimations().flatMap((animation) => {
      const effect = animation.effect as KeyframeEffect | null;
      if (animation.playState !== 'running' || !effect) return [];
      const moves = effect.getKeyframes().some((frame) => ['transform', 'translate', 'scale', 'rotate'].some((key) => key in frame));
      const target = effect.target as Element | null;
      return moves ? [`${target?.tagName ?? '?'} ${String(target?.getAttribute('class') ?? '').slice(0, 80)}`] : [];
    }),
  );
  expect(moving, `${where}: transform animations with reduced motion`).toEqual([]);
  const places = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('[data-reveal], [class*="animate-rise"], h1')].slice(0, 60).map((element) => {
        const box = element.getBoundingClientRect();
        return `${Math.round(box.x)},${Math.round(box.y)}`;
      }),
    );
  const first = await places();
  await page.waitForTimeout(120);
  expect(await places(), `${where}: revealed elements keep their place`).toEqual(first);
}

test('a page change ends within 400 ms and lets clicks through', async ({ page }) => {
  await page.addInitScript(() => {
    const timed = window as unknown as Timed;
    timed.__pageChanges = [];
    timed.__pageSettled = [];
    if (!document.startViewTransition) return;
    const start = document.startViewTransition.bind(document);
    // The motion itself: once the old and new pages are captured (`ready`), the longest of the transition's
    // own animations, as the browser schedules them (the design, whatever else the runner is doing); and,
    // separately, how long until the transition has settled, so a stuck transition still fails.
    document.startViewTransition = ((update: Parameters<typeof start>[0]) => {
      const transition = start(update);
      transition.ready
        .then(() => {
          const began = performance.now();
          const ends = document
            .getAnimations()
            .filter((animation) => (animation.effect as KeyframeEffect | null)?.pseudoElement?.startsWith('::view-transition'))
            .map((animation) => Number(animation.effect?.getComputedTiming().endTime ?? 0));
          if (ends.length > 0) timed.__pageChanges.push(Math.max(...ends));
          return transition.finished.then(() => timed.__pageSettled.push(performance.now() - began));
        })
        .catch(() => undefined);
      return transition;
    }) as typeof document.startViewTransition;
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInAsAdmin(page);
  const menu = page.getByRole('complementary', { name: 'Main menu' });
  for (const name of ['Campaigns', 'Templates', 'Contacts', 'Flows']) {
    await menu.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  }
  await expect.poll(() => page.evaluate(() => (window as unknown as Timed).__pageSettled.length)).toBeGreaterThanOrEqual(3);
  const { changes, settled } = await page.evaluate(() => {
    const timed = window as unknown as Timed;
    return { changes: timed.__pageChanges, settled: timed.__pageSettled };
  });
  // Every page change is designed to end within 400 ms (DESIGN.md "Motion": 260 ms), and every one has
  // settled within 1.5 s even on a busy runner.
  expect(changes.length, 'the page changes ran as view transitions').toBeGreaterThanOrEqual(3);
  expect(Math.max(...changes), `page change animations last ${changes.map((ms) => Math.round(ms)).join(', ')} ms`).toBeLessThan(400);
  expect(Math.max(...settled), `page changes settled after ${settled.map((ms) => Math.round(ms)).join(', ')} ms`).toBeLessThan(1500);

  // The transition's overlay never catches a click.
  const overlayLetsClicksThrough = await page.evaluate(() => {
    const walk = (rules: CSSRuleList): boolean =>
      [...rules].some((rule) =>
        rule instanceof CSSStyleRule
          ? rule.selectorText.split(',').some((s) => s.trim() === '::view-transition') && rule.style.pointerEvents === 'none'
          : 'cssRules' in rule && walk((rule as CSSGroupingRule).cssRules),
      );
    return [...document.styleSheets].some((sheet) => {
      try {
        return walk(sheet.cssRules);
      } catch {
        return false;
      }
    });
  });
  expect(overlayLetsClicksThrough).toBe(true);
});

test('a skeleton gives way to the page with a layout shift under 0.1', async ({ page }) => {
  await page.addInitScript(() => {
    const timed = window as unknown as Timed;
    timed.__shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean }>) {
        if (!entry.hadRecentInput) timed.__shift += entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInAsAdmin(page);
  for (const path of ['/', '/campaigns', '/contacts', '/templates']) {
    await page.goto(path);
    await noSkeletons(page);
    await page.waitForTimeout(400);
    const shift = await page.evaluate(() => (window as unknown as Timed).__shift);
    expect(shift, `${path}: layout shift while it loaded`).toBeLessThan(0.1);
  }
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('nothing moves on sign-in, home, a campaign, live chat, a flow and the phone app', async ({ page, browser }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/login');
    await expectStill(page, 'sign-in');
    await signInAsAdmin(page);
    await expectStill(page, 'home');

    await page.goto('/campaigns');
    await noSkeletons(page);
    const campaign = page.getByRole('table', { name: 'Campaigns' }).getByRole('link').first();
    if (await campaign.count()) {
      await campaign.click();
      await expect(page).toHaveURL(/\/campaigns\/[0-9a-f-]{36}$/);
      await expectStill(page, 'a campaign');
    }

    await page.goto('/inbox');
    await expectStill(page, 'live chat');

    await page.goto('/flows');
    await noSkeletons(page);
    const flow = page.locator('a[href^="/flows/"]').filter({ hasNotText: /^New/ }).first();
    if (await flow.count()) {
      await flow.click();
      await expect(page).toHaveURL(/\/flows\/[0-9a-f-]{36}$/);
      await expectStill(page, 'a flow');
    }

    const phone = await (await browser.newContext({ ...PHONE, reducedMotion: 'reduce' })).newPage();
    await signInOnPhone(phone);
    // The app is ready once its sections and the chat list (or its empty state) are drawn.
    await expect(phone.getByRole('navigation', { name: 'App sections' })).toBeVisible();
    await phone.waitForFunction(() => document.querySelector('[data-testid="conversation-row"], [data-empty-state]'), undefined, { timeout: 20_000 });
    await expectStill(phone, 'the phone app');
    await phone.context().close();
  });
});

test('a new chat message is highlighted and the timeline keeps the reading position', async ({ page }) => {
  test.setTimeout(180_000);
  const suffix = String(Date.now()).slice(-7);
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInAsAdmin(page);
  const headers = await csrfHeaders(page);
  const { phoneNumberId } = await connectMockNumber(page, 'Motion', suffix);
  const name = `Motion Customer ${suffix}`;
  mockInbound(`--from +97150${suffix} --name "${name}" --text "Where is my order?" --phone-number-id ${phoneNumberId}`);

  await page.goto('/inbox');
  const row = page.getByTestId('conversation-row').filter({ hasText: name });
  await expect(row).toBeVisible({ timeout: 20_000 });
  await row.click();
  await expect(page).toHaveURL(/[?&]c=[0-9a-f-]{36}/);
  const chatId = new URL(page.url()).searchParams.get('c')!;
  // A timeline long enough to scroll: notes from the team.
  for (let i = 1; i <= 16; i++) {
    const note = await page.request.post(`/api/inbox/conversations/${chatId}/notes`, { headers, data: { text: `Checking the order, note ${i}` } });
    expect(note.status()).toBe(201);
  }
  await page.reload();
  const timeline = page.getByTestId('timeline');
  await expect(timeline).toContainText('note 16');
  await expect.poll(() => timeline.evaluate((box) => box.scrollHeight > box.clientHeight + 200)).toBe(true);

  // The member reads from the top when the customer writes again.
  await timeline.evaluate((box) => box.scrollTo({ top: 0 }));
  await expect.poll(() => timeline.evaluate((box) => box.scrollTop)).toBe(0);
  mockInbound(`--from +97150${suffix} --name "${name}" --text "Any news?" --phone-number-id ${phoneNumberId}`);
  const fresh = timeline.getByTestId('chat-item').filter({ hasText: 'Any news?' });
  await expect(fresh).toHaveAttribute('data-fresh', 'true', { timeout: 20_000 });
  expect(await timeline.evaluate((box) => box.scrollTop), 'the reading position stays').toBeLessThanOrEqual(1);
  // Earlier messages are not highlighted.
  await expect(timeline.locator('[data-fresh]')).toHaveCount(1);

  const jump = page.getByTestId('new-messages');
  await expect(jump).toHaveText(/New message/);
  await jump.click();
  await expect.poll(() => timeline.evaluate((box) => box.scrollHeight - box.scrollTop - box.clientHeight)).toBeLessThan(120);
  await expect(jump).toHaveCount(0);
});
