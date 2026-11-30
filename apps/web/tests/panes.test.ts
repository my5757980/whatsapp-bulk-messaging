import { describe, expect, it } from 'vitest';
import { activePane, paneHref, visiblePanes, type PaneRule } from '../src/lib/design/panes';

// T011 (feature 012, FR-005, data-model §3 pattern P): one pane on phones chosen by `?pane=`, two on
// tablets, all panes as soon as their width is reached (three-pane live chat from 1280 px).
const LIVE_CHAT: PaneRule[] = [{ id: 'list' }, { id: 'chat' }, { id: 'profile', from: 'laptop' }];
const DESIGNER: PaneRule[] = [{ id: 'form' }, { id: 'preview', from: 'desktop' }];

describe('visiblePanes', () => {
  it('shows only the first pane on a phone without a pane in the URL', () => {
    expect(visiblePanes(360, LIVE_CHAT, null)).toEqual(['list']);
  });

  it('shows the pane the URL names on a phone, one at a time', () => {
    expect(visiblePanes(390, LIVE_CHAT, 'chat')).toEqual(['chat']);
    expect(visiblePanes(390, LIVE_CHAT, 'profile')).toEqual(['profile']);
  });

  it('ignores an unknown pane in the URL', () => {
    expect(visiblePanes(390, LIVE_CHAT, 'nope')).toEqual(['list']);
  });

  it('shows two panes on a tablet; the third waits for its width', () => {
    expect(visiblePanes(768, LIVE_CHAT, 'profile')).toEqual(['list', 'chat']);
    expect(visiblePanes(959, LIVE_CHAT, null)).toEqual(['list', 'chat']);
  });

  it('shows two panes on a portrait tablet next to the icon rail (768 px − 72 px)', () => {
    expect(visiblePanes(696, LIVE_CHAT, null)).toEqual(['list', 'chat']);
    expect(visiblePanes(672, LIVE_CHAT, 'chat')).toEqual(['list', 'chat']);
  });

  it('keeps one pane just under the tablet width (a phone turned sideways)', () => {
    expect(visiblePanes(671, LIVE_CHAT, 'chat')).toEqual(['chat']);
  });

  it('shows all three live chat panes from a 960 px container (a 1280 px laptop with the side menu)', () => {
    expect(visiblePanes(960, LIVE_CHAT, null)).toEqual(['list', 'chat', 'profile']);
    expect(visiblePanes(1020, LIVE_CHAT, null)).toEqual(['list', 'chat', 'profile']);
    expect(visiblePanes(2560, LIVE_CHAT, null)).toEqual(['list', 'chat', 'profile']);
  });

  it('shows a designer preview from 1024 px', () => {
    expect(visiblePanes(900, DESIGNER, null)).toEqual(['form']);
    expect(visiblePanes(1024, DESIGNER, null)).toEqual(['form', 'preview']);
  });

  it('handles a screen with no panes', () => {
    expect(visiblePanes(1280, [], null)).toEqual([]);
    expect(activePane([], 'x')).toBe('');
  });
});

describe('paneHref', () => {
  it('keeps the other query values and sets the pane', () => {
    expect(paneHref('/inbox', '?c=abc', 'chat')).toBe('/inbox?c=abc&pane=chat');
    expect(paneHref('/inbox', 'c=abc&pane=list', 'profile')).toBe('/inbox?c=abc&pane=profile');
  });
});
