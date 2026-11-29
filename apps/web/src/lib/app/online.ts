'use client';

import { useSyncExternalStore } from 'react';
import { isOnlineNow, subscribeNetwork } from './network';

/** True while the app can reach the server (research R4); the server render assumes online. */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribeNetwork, isOnlineNow, () => true);
}

/** The short reason shown on buttons that need a connection. */
export const OFFLINE_REASON = 'You are offline. This needs a connection.';
