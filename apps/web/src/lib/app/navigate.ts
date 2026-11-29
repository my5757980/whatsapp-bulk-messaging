'use client';

import { usePathname } from 'next/navigation';
import { useCallback } from 'react';

// Feature 011 (research R2): the phone shell lives on one route, /m/[[...screen]]. Screens change with
// the History API, which the App Router follows (usePathname), so moving around needs no network.

export type AppTab = 'chats' | 'contacts' | 'results' | 'more';

export interface AppScreen {
  /** null for /m itself: the shell picks the member's first screen. */
  tab: AppTab | null;
  /** A chat or contact id, or a sub-screen such as "alerts". */
  id: string | null;
  /** The broadcast wizard and the phone import. */
  sub: 'broadcast' | 'import' | null;
}

export function parseScreen(pathname: string | null | undefined): AppScreen {
  const [root, first, second] = (pathname ?? '').split('/').filter(Boolean);
  if (root !== 'm' || !first) return { tab: null, id: null, sub: null };
  switch (first) {
    case 'chats':
    case 'results':
    case 'more':
      return { tab: first, id: second ?? null, sub: null };
    case 'contacts':
      return second === 'import' ? { tab: 'contacts', id: null, sub: 'import' } : { tab: 'contacts', id: second ?? null, sub: null };
    case 'broadcast':
      return { tab: 'results', id: null, sub: 'broadcast' };
    default:
      return { tab: null, id: null, sub: null };
  }
}

export function appPath(tab: AppTab | 'broadcast', id?: string | null): string {
  return id ? `/m/${tab}/${encodeURIComponent(id)}` : `/m/${tab}`;
}

let previousPath: string | null = null;

/** Moves to another phone screen without a page load. */
export function useAppNavigate(): (path: string, options?: { replace?: boolean }) => void {
  return useCallback((path: string, options?: { replace?: boolean }) => {
    if (path === window.location.pathname) return;
    previousPath = window.location.pathname;
    if (options?.replace) window.history.replaceState(null, '', path);
    else window.history.pushState(null, '', path);
  }, []);
}

/** Back to `fallback`: the browser's back when the member came from there, else a replace. */
export function goBack(fallback: string): void {
  if (previousPath === fallback) {
    previousPath = null;
    window.history.back();
  } else {
    window.history.replaceState(null, '', fallback);
  }
}

export function useScreen(): AppScreen {
  return parseScreen(usePathname());
}
