import type { Page } from '@playwright/test';

/** The development server's live-reload socket retries every second offline; its errors hide the rest. */
const NOISE = /_next\/(?:webpack-)?hmr|WebSocket connection to/;

/**
 * Collects browser errors, failed requests and failed API calls, and adds them (with the visible page
 * text and any extra state) to the message of a failing check, so CI annotations show why a step failed.
 */
export function collectDiagnostics(page: Page) {
  const notes: string[] = [];
  const add = (note: string) => {
    if (notes.at(-1) !== note) notes.push(note);
  };
  page.on('pageerror', (error) => add(`pageerror: ${error.message.slice(0, 300)}`));
  page.on('console', (message) => {
    const text = message.text();
    if (message.type() === 'error' && !NOISE.test(text)) add(`console: ${text.slice(0, 300)}`);
  });
  page.on('requestfailed', (request) => {
    const url = request.url();
    if (!NOISE.test(url)) add(`failed: ${request.method()} ${new URL(url).pathname} (${request.failure()?.errorText ?? 'no reason'})`);
  });
  page.on('response', (response) => {
    if (response.url().includes('/api/') && response.status() >= 400) {
      add(`HTTP ${response.status()} ${response.request().method()} ${new URL(response.url()).pathname}`);
    }
  });
  return {
    async check(step: () => Promise<void>, extra?: () => Promise<string>): Promise<void> {
      try {
        await step();
      } catch (error) {
        const text = await page.locator('body').innerText().catch(() => '(no page text)');
        const more = extra ? await extra().catch((e: unknown) => `(state unavailable: ${(e as Error).message})`) : '';
        throw new Error(
          `${(error as Error).message}\n--- page text:\n${text.slice(0, 600)}\n--- browser notes:\n${notes.slice(-15).join('\n') || '(none)'}${more ? `\n--- state:\n${more}` : ''}`,
          { cause: error },
        );
      }
    },
  };
}
