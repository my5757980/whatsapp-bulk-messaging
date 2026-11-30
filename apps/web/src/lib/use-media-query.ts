'use client';

import { useSyncExternalStore } from 'react';

/**
 * Whether a media query matches, kept up to date (feature 012). For layout that CSS alone cannot do, such
 * as showing a panel on a laptop and the same content in a sheet on a phone without rendering it twice.
 * `serverValue` is used before the page runs in the browser.
 */
export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', notify);
      return () => list.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}
