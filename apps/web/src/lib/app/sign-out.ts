'use client';

import type { QueryClient } from '@tanstack/react-query';
import { api } from '../api-client';
import { deleteMemberData } from './persist';
import { turnOffAlertsHere } from './push';

/**
 * Signing out on a phone (FR-020, research R4): this phone's alert device goes while the session is
 * still valid, then the member's cached chats and drafts, then the session. A full page load drops
 * every in-memory copy. An expired session (401) does not come here, so drafts survive it.
 */
export async function signOutOnThisPhone(queryClient: QueryClient, userId: string | null): Promise<void> {
  await turnOffAlertsHere();
  if (userId) await deleteMemberData(userId);
  await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
  queryClient.clear();
  window.location.assign('/login');
}
