import { afterEach, describe, expect, it, vi } from 'vitest';
import { deviceKind, isStandalone, phonePlatform } from '../src/lib/app/display';
import { appPath, parseScreen } from '../src/lib/app/navigate';
import { isOnlineNow, reportNetworkResult, subscribeNetwork } from '../src/lib/app/network';
import { OPEN_GRACE_MS, shouldApplyUpdate, updateNotice } from '../src/lib/app/sw-client';

// T013 (feature 011): the app helpers - display mode, platform, screens, the update rule and the
// network state.
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const IPAD_DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36';

function fakeWindow(standaloneQuery: boolean, iosStandalone?: boolean): Window {
  return {
    matchMedia: (query: string) => ({ matches: standaloneQuery && query.includes('standalone') }),
    navigator: { standalone: iosStandalone },
  } as unknown as Window;
}

describe('display mode and platform', () => {
  it('knows the installed app from the display mode or the iOS flag', () => {
    expect(isStandalone(fakeWindow(true))).toBe(true);
    expect(isStandalone(fakeWindow(false, true))).toBe(true);
    expect(isStandalone(fakeWindow(false))).toBe(false);
    expect(deviceKind(fakeWindow(true))).toBe('APP');
    expect(deviceKind(fakeWindow(false))).toBe('BROWSER');
  });

  it('tells phones, iPads that look like desktops, and computers apart', () => {
    expect(phonePlatform({ userAgent: ANDROID, maxTouchPoints: 5 })).toBe('android');
    expect(phonePlatform({ userAgent: IPHONE, maxTouchPoints: 5 })).toBe('ios');
    expect(phonePlatform({ userAgent: IPAD_DESKTOP, maxTouchPoints: 5 })).toBe('ios');
    expect(phonePlatform({ userAgent: IPAD_DESKTOP, maxTouchPoints: 0 })).toBe('desktop');
    expect(phonePlatform({ userAgent: WINDOWS, maxTouchPoints: 0 })).toBe('desktop');
    expect(phonePlatform({ userAgent: 'SomethingElse/1.0', maxTouchPoints: 0 })).toBe('other');
  });
});

describe('phone screens', () => {
  it('reads the screen from the path', () => {
    expect(parseScreen('/m')).toEqual({ tab: null, id: null, sub: null });
    expect(parseScreen('/m/chats')).toEqual({ tab: 'chats', id: null, sub: null });
    expect(parseScreen('/m/chats/0190abc')).toEqual({ tab: 'chats', id: '0190abc', sub: null });
    expect(parseScreen('/m/contacts/import')).toEqual({ tab: 'contacts', id: null, sub: 'import' });
    expect(parseScreen('/m/contacts/42')).toEqual({ tab: 'contacts', id: '42', sub: null });
    expect(parseScreen('/m/results')).toEqual({ tab: 'results', id: null, sub: null });
    expect(parseScreen('/m/broadcast')).toEqual({ tab: 'results', id: null, sub: 'broadcast' });
    expect(parseScreen('/m/more/alerts')).toEqual({ tab: 'more', id: 'alerts', sub: null });
    expect(parseScreen('/m/unknown')).toEqual({ tab: null, id: null, sub: null });
    expect(parseScreen('/campaigns')).toEqual({ tab: null, id: null, sub: null });
    expect(parseScreen(null)).toEqual({ tab: null, id: null, sub: null });
  });

  it('builds paths', () => {
    expect(appPath('chats')).toBe('/m/chats');
    expect(appPath('chats', 'a b')).toBe('/m/chats/a%20b');
    expect(appPath('broadcast')).toBe('/m/broadcast');
  });
});

describe('when a new version takes over', () => {
  const base = { atStart: false, hidden: false, openedAt: 1_000, now: 1_000, typed: false };

  it('takes over at start and when the app is in the background', () => {
    expect(shouldApplyUpdate({ ...base, atStart: true, typed: true, now: 999_999 })).toBe(true);
    expect(shouldApplyUpdate({ ...base, hidden: true, typed: true, now: 999_999 })).toBe(true);
  });

  it('takes over just after opening only if nothing has been typed', () => {
    expect(shouldApplyUpdate({ ...base, now: 1_000 + OPEN_GRACE_MS })).toBe(true);
    expect(shouldApplyUpdate({ ...base, now: 1_000 + OPEN_GRACE_MS + 1 })).toBe(false);
    expect(shouldApplyUpdate({ ...base, typed: true })).toBe(false);
  });

  it('announces "Updated" only after a different version was seen', () => {
    expect(updateNotice(null, 'v2')).toBeNull();
    expect(updateNotice('v2', 'v2')).toBeNull();
    expect(updateNotice('v1', 'v2')).toBe('v2');
    expect(updateNotice('v1', null)).toBeNull();
  });
});

describe('network state', () => {
  afterEach(() => reportNetworkResult(true));

  it('goes offline when a request gets no answer, and back when one does or the browser is online again', () => {
    const listener = vi.fn();
    const stop = subscribeNetwork(listener);
    expect(isOnlineNow()).toBe(true);
    reportNetworkResult(false);
    expect(isOnlineNow()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(1);
    reportNetworkResult(false);
    expect(listener).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('online'));
    expect(isOnlineNow()).toBe(true);
    reportNetworkResult(false);
    reportNetworkResult(true);
    expect(isOnlineNow()).toBe(true);
    stop();
  });
});
