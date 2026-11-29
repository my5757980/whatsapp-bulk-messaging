'use client';

import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { api } from './api-client';
import type { ChatItemPage, ConversationDetail, ConversationList, ConversationState } from './inbox-types';
import { queryKeys } from './query';

// Live chat queries shared by the dashboard (feature 002) and the phone app (feature 011, T025/T026).

export type ChatListTab = ConversationState | 'HISTORY';

export const CHAT_LIST_TABS: Array<{ tab: ChatListTab; label: string }> = [
  { tab: 'ACTIVE', label: 'Open' },
  { tab: 'REQUESTING', label: 'Waiting for agent' },
  { tab: 'INTERVENED', label: 'Taken' },
  { tab: 'HISTORY', label: 'Past chats' },
];

export function chatListFilters(input: { tab: ChatListTab; q?: string; numberId?: string; tagId?: string; mine?: boolean }): Record<string, string> {
  return {
    ...(input.tab === 'HISTORY' ? { view: 'history' } : { view: 'live', state: input.tab }),
    ...(input.q ? { q: input.q } : {}),
    ...(input.numberId ? { numberId: input.numberId } : {}),
    ...(input.tagId ? { tagId: input.tagId } : {}),
    ...(input.mine ? { mine: 'true' } : {}),
  };
}

export function useConversations(filters: Record<string, string>) {
  return useInfiniteQuery({
    queryKey: queryKeys.inboxConversations(filters),
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ ...filters, limit: '30' });
      if (pageParam) params.set('cursor', pageParam);
      return api<ConversationList>(`/inbox/conversations?${params.toString()}`);
    },
    initialPageParam: '' as string,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

export function useInboxNumbers() {
  return useQuery({ queryKey: ['inbox', 'numbers'], queryFn: () => api<Array<{ id: string; label: string }>>('/inbox/numbers') });
}

export function useChatDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.inboxConversation(id),
    queryFn: () => api<ConversationDetail>(`/inbox/conversations/${id}`),
  });
}

export function useChatTimeline(id: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.inboxItems(id),
    queryFn: ({ pageParam }) => api<ChatItemPage>(`/inbox/conversations/${id}/items${pageParam ? `?before=${encodeURIComponent(pageParam)}` : ''}`),
    initialPageParam: '' as string,
    getNextPageParam: (page) => page.nextBefore ?? undefined,
  });
}

/** Marks the chat read at most every 3 s while it is open and the page is visible (R8). */
export function useMarkRead(id: string, newestItemId: string | undefined) {
  const queryClient = useQueryClient();
  const last = useRef(0);
  useEffect(() => {
    if (!newestItemId || document.visibilityState !== 'visible') return;
    const now = Date.now();
    if (now - last.current < 3_000) return;
    last.current = now;
    void api(`/inbox/conversations/${id}/read`, { method: 'POST' })
      .then(() => {
        void queryClient.invalidateQueries({ queryKey: queryKeys.inboxUnread });
        void queryClient.invalidateQueries({ queryKey: queryKeys.inboxLists });
      })
      .catch(() => undefined);
  }, [id, newestItemId, queryClient]);
}

/** "14:05" today, "3 Nov" before. */
export function chatTime(value: string): string {
  const date = new Date(value);
  const sameDay = date.toDateString() === new Date().toDateString();
  return new Intl.DateTimeFormat(undefined, sameDay ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' }).format(date);
}

/** "5h 12m" until a reply window closes, or null when it has. */
export function timeLeft(windowEndsAt: string | null, now: number): string | null {
  if (!windowEndsAt) return null;
  const ms = new Date(windowEndsAt).getTime() - now;
  if (ms <= 0) return null;
  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.floor((ms % 3_600_000) / 60_000);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}
