import { Injectable, Logger } from '@nestjs/common';
import { deviceKind, isLinkCode, isPreviewRequest } from '@wbm/shared';
import { MetricsService } from '../../../common/metrics/metrics.service.js';
import { ClickRecorder } from './click-recorder.js';
import { LinkRateLimiter } from './link-rate-limiter.js';
import { LinkResolver } from './link-resolver.js';

export interface LinkRequest {
  method: string;
  userAgent?: string | undefined;
  purpose?: string | undefined;
  secPurpose?: string | undefined;
  /** Used only for the rate limit, as a salted hash; never stored with a click (FR-003). */
  ip?: string | undefined;
}

export interface LinkResponse {
  status: 302 | 404 | 429;
  headers: Record<string, string>;
  body?: string;
}

export const NO_CACHE = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' };
export const PAGE_HEADERS = {
  ...NO_CACHE,
  'Content-Type': 'text/html; charset=utf-8',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
  'X-Robots-Tag': 'noindex',
};

export const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/**
 * The platform's mark (the web app's LogoMark) drawn inline, and the Lagoon & Ink palette as plain values
 * (feature 012, T084): these pages load nothing, so they stay inside their CSP (default-src 'none').
 */
const MARK =
  '<svg viewBox="0 0 32 32" width="44" height="44" aria-hidden="true" focusable="false" data-logo-mark=""><defs><linearGradient id="mark" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#62d4be"/><stop offset="1" stop-color="#5e4bc9"/></linearGradient></defs><path d="M16 3C8.8 3 3 8.3 3 14.9c0 3.3 1.4 6.2 3.7 8.4l-1.1 4.9a.9.9 0 0 0 1.2 1l5.2-2.3c1.3.4 2.6.6 4 .6 7.2 0 13-5.3 13-11.9S23.2 3 16 3Z" fill="url(#mark)"/><path d="M8.6 18.2c2.3 0 3-4.6 5.5-4.6s2.6 3.1 5 3.1 2.7-3.4 4.3-3.4" fill="none" stroke="#f8fdfb" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const STYLE =
  '<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px 16px;background:#f4f7f6;color:#13252b;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}main{width:100%;max-width:28rem;background:#fff;border:1px solid #dce5e2;border-radius:20px;padding:28px 24px;text-align:center;box-shadow:0 1px 2px rgba(15,34,41,.06),0 10px 28px rgba(15,34,41,.08)}h1{margin:16px 0 8px;font-size:1.3rem;line-height:1.3;letter-spacing:-.01em}p{margin:0;color:#53646a}.action{display:inline-block;margin-top:20px;padding:12px 20px;border-radius:12px;background:#0e6b66;color:#f7fcfb;font-weight:600;text-decoration:none}.action:focus-visible{outline:3px solid #0e6b66;outline-offset:2px}</style>';

/**
 * A short page of our own, for unknown, unusable and limited links (also used by 006 chat links, 007 ad
 * links and 008 pay links): the mark, a title, a sentence and at most one way onward. Everything it shows
 * is escaped.
 */
export function page(title: string, text: string, action?: { href: string; label: string }): string {
  const onward = action ? `<a class="action" href="${escapeHtml(action.href)}">${escapeHtml(action.label)}</a>` : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title>${STYLE}</head><body><main>${MARK}<h1>${escapeHtml(title)}</h1><p>${escapeHtml(text)}</p>${onward}</main></body></html>`;
}

export const NOT_AVAILABLE = page('This link is not available', 'The link may be mistyped or no longer in use. Please check the message you received.');
export const TOO_MANY = page('Please try again shortly', 'Too many links were opened from this connection. Please wait a minute and try again.');

/**
 * The public tracked-link route (FR-003 - FR-005): send the visitor on at once, count real clicks
 * only, and never send anyone onward from an unknown code.
 */
@Injectable()
export class LinkRedirectService {
  private readonly logger = new Logger(LinkRedirectService.name);

  constructor(
    private readonly resolver: LinkResolver,
    private readonly recorder: ClickRecorder,
    private readonly limiter: LinkRateLimiter,
    private readonly metrics: MetricsService,
  ) {}

  async open(code: string, request: LinkRequest): Promise<LinkResponse> {
    const done = this.metrics.linkRedirectDuration.startTimer();
    try {
      return await this.answer(code, request);
    } finally {
      done();
    }
  }

  private async answer(code: string, request: LinkRequest): Promise<LinkResponse> {
    if (!(await this.limiter.allow(request.ip))) {
      this.metrics.linkClicksTotal.inc({ kind: 'limited' });
      return { status: 429, headers: { ...PAGE_HEADERS, 'Retry-After': '60' }, body: TOO_MANY };
    }
    const link = isLinkCode(code) ? await this.resolver.resolve(code) : null;
    if (!link) {
      this.metrics.linkClicksTotal.inc({ kind: 'unknown' });
      return { status: 404, headers: PAGE_HEADERS, body: NOT_AVAILABLE };
    }

    const preview = isPreviewRequest(request);
    this.metrics.linkClicksTotal.inc({ kind: preview ? 'preview' : 'click' });
    if (!preview) {
      try {
        await this.recorder.record(link, deviceKind(request.userAgent));
      } catch (error) {
        // A failed click record never keeps the visitor from the destination.
        this.logger.warn({ err: error, linkId: link.linkId }, 'Could not record a link click');
      }
    }
    return { status: 302, headers: { Location: link.destination, ...NO_CACHE } };
  }
}
