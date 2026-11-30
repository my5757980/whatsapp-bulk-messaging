import { describe, expect, it } from 'vitest';
import { NOT_AVAILABLE, PAGE_HEADERS, TOO_MANY, escapeHtml, page } from '../../../src/modules/growth/links/link-redirect.service.js';

// T081 (feature 012, US6, FR-029): our page for unknown, unusable and limited links escapes what it
// shows, carries the identity inline (styles and the logo mark), and loads nothing, so it stays within its
// CSP.

describe('the link page', () => {
  it('escapes its title, text and onward link', () => {
    const html = page('<script>alert(1)</script>', 'Tom & "Jerry" <b>', { href: 'https://wa.me/971500000000?text="hi"&x=<y>', label: 'Back <now>' });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('Tom &amp; &quot;Jerry&quot; &lt;b&gt;');
    expect(html).toContain('href="https://wa.me/971500000000?text=&quot;hi&quot;&amp;x=&lt;y&gt;"');
    expect(html).toContain('Back &lt;now&gt;');
    expect(escapeHtml(`'`)).toBe('&#39;');
  });

  it('carries the identity inline: the palette, the logo mark and one heading', () => {
    for (const html of [NOT_AVAILABLE, TOO_MANY, page('Paid', 'Thank you.')]) {
      expect(html).toMatch(/^<!doctype html><html lang="en">/);
      expect(html).toContain('<meta name="viewport" content="width=device-width, initial-scale=1">');
      expect(html).toContain('<meta name="robots" content="noindex">');
      expect(html).toMatch(/<style>[^<]*#007d65[^<]*<\/style>/);
      const mark = html.match(/<svg [^>]*>/)?.[0] ?? '';
      expect(mark).toContain('data-logo-mark=""');
      expect(mark).toContain('aria-hidden="true"');
      expect(html.match(/<h1>/g)).toHaveLength(1);
    }
    expect(NOT_AVAILABLE).toContain('<h1>This link is not available</h1>');
    expect(TOO_MANY).toContain('<h1>Please try again shortly</h1>');
  });

  it('shows at most one way onward, only when asked', () => {
    expect(page('Gone', 'Ask for a new link.')).not.toContain('<a ');
    const html = page('Paid', 'Thank you.', { href: 'https://wa.me/971500000000', label: 'Back to WhatsApp' });
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).toContain('<a class="action" href="https://wa.me/971500000000">Back to WhatsApp</a>');
  });

  it('loads no resource, so default-src none still holds', () => {
    for (const html of [NOT_AVAILABLE, TOO_MANY, page('Paid', 'Thank you.', { href: 'https://wa.me/1', label: 'Back' })]) {
      expect(html).not.toMatch(/<script|<link|<img|<iframe|<object|<embed|\ssrc=|url\((?!#)|@import|@font-face/i);
    }
    expect(PAGE_HEADERS['Content-Security-Policy']).toBe("default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'");
  });
});
