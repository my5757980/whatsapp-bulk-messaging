'use client';

import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { LiveHighlight } from '@/components/motion/live-highlight';
import { STAGGER_CLASS, staggerStyle } from '@/lib/design/motion';
import { flipMoves } from '@/lib/motion/flip';
import { loadGsap, loadedGsap, prefersReducedMotion } from '@/lib/motion/gsap';
import { api } from '@/lib/api-client';
import { CHAT_LIST_TABS, chatListFilters, chatTime, useConversations, useInboxNumbers, type ChatListTab } from '@/lib/inbox-queries';
import { initials } from '@/lib/initials';
import { Can } from '@/lib/permissions';
import { cn } from '@/lib/utils';

const EMPTY_TEXT: Record<ChatListTab, string> = {
  ACTIVE: 'Chats with customers who wrote in the last 24 hours show here.',
  REQUESTING: 'Customers who ask for a person show here until someone takes the chat.',
  INTERVENED: 'Chats a member took show here until they close them.',
  HISTORY: 'Chats whose 24-hour window closed show here.',
};

/** The list's shape while it loads. */
function ListSkeleton() {
  return (
    <li role="status" aria-busy="true" className="grid gap-1 p-2">
      <span className="sr-only">Loading chats</span>
      {Array.from({ length: 7 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-lg p-2">
          <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-4/5" />
          </div>
        </div>
      ))}
    </li>
  );
}

/** Chat list with the live tabs, Past chats and search (T035; feature 012, T034). */
export function ConversationList({ selectedId, onSelect }: { selectedId: string | null; onSelect: (id: string) => void }) {
  const [tab, setTab] = useState<ChatListTab>('ACTIVE');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [numberId, setNumberId] = useState('');
  const [tagId, setTagId] = useState('');
  const [mine, setMine] = useState(false);
  const numbers = useInboxNumbers();
  const tags = useQuery({ queryKey: ['tags'], queryFn: () => api<Array<{ id: string; name: string }>>('/tags') });
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const list = useConversations(chatListFilters({ tab, q, numberId, tagId, mine }));
  const counts = list.data?.pages[0]?.counts;
  const chats = list.data?.pages.flatMap((p) => p.items) ?? [];

  // Feature 013 (FR-010): when a customer writes and their chat jumps to the top, the rows slide to their
  // new places (FLIP) instead of jumping, so the member sees what moved. GSAP is fetched once in the
  // background; until it is there, or with reduced motion, rows simply take their new places.
  const listRef = useRef<HTMLUListElement>(null);
  const tops = useRef<Map<string, number>>(new Map());
  const order = chats.map((c) => c.id).join(',');
  useEffect(() => {
    if (!prefersReducedMotion()) void loadGsap().catch(() => undefined);
  }, []);
  useLayoutEffect(() => {
    const box = listRef.current;
    if (!box) return;
    const next = new Map<string, number>();
    box.querySelectorAll<HTMLElement>('[data-flip-id]').forEach((row) => next.set(row.dataset.flipId ?? '', row.offsetTop));
    const gsap = loadedGsap();
    if (gsap && !prefersReducedMotion()) {
      for (const move of flipMoves(tops.current, next)) {
        const row = box.querySelector<HTMLElement>(`[data-flip-id="${CSS.escape(move.id)}"]`);
        if (row) gsap.fromTo(row, { y: move.from }, { y: 0, duration: 0.45, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform' });
      }
    }
    tops.current = next;
  }, [order]);
  const filtered = Boolean(q || numberId || tagId || mine);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="grid gap-2.5 border-b p-3">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-display text-lg font-semibold tracking-tight">Live chat</h1>
          <Can permission="inbox.metrics">
            <Link href="/inbox/team" className="inline-flex min-h-11 items-center text-xs font-medium text-muted-foreground hover:text-foreground lg:min-h-0">
              Team view →
            </Link>
          </Can>
        </div>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label="Chat lists">
          {CHAT_LIST_TABS.map((t) => (
            <button
              key={t.tab}
              role="tab"
              aria-selected={tab === t.tab}
              onClick={() => setTab(t.tab)}
              className={cn(
                'flex items-center justify-between gap-1 rounded-md px-2 py-1.5 text-left text-xs transition-colors max-lg:min-h-11',
                tab === t.tab ? 'bg-card font-medium text-foreground shadow-soft' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span className="truncate">{t.label}</span>
              {counts && (
                <span
                  className={cn(
                    'shrink-0 rounded-full px-1.5 text-[11px] tabular-nums',
                    t.tab === 'REQUESTING' && counts[t.tab] > 0 ? 'bg-warning-soft text-warning-text' : 'text-muted-foreground',
                  )}
                >
                  ({counts[t.tab]})
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input placeholder="Search name or number" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search chats" className="pl-9" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(numbers.data?.length ?? 0) > 1 && (
            <NativeSelect aria-label="Filter by number" value={numberId} onChange={(e) => setNumberId(e.target.value)}>
              <option value="">All numbers</option>
              {numbers.data?.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.label}
                </option>
              ))}
            </NativeSelect>
          )}
          <NativeSelect aria-label="Filter by tag" value={tagId} onChange={(e) => setTagId(e.target.value)}>
            <option value="">All tags</option>
            {tags.data?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </NativeSelect>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs lg:min-h-0">
            <input type="checkbox" className="h-4 w-4 accent-primary" checked={mine} onChange={(e) => setMine(e.target.checked)} />
            Only my chats
          </label>
        </div>
      </div>
      <ul ref={listRef} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5" data-testid="conversation-list">
        {list.isLoading && <ListSkeleton />}
        {!list.isLoading && chats.length === 0 && (
          <li>
            <EmptyState
              art="chats"
              variant={filtered ? 'nothing-found' : 'empty'}
              title="No chats here."
              description={filtered ? 'No chat matches these filters.' : EMPTY_TEXT[tab]}
              onClearFilters={
                filtered
                  ? () => {
                      setSearch('');
                      setQ('');
                      setNumberId('');
                      setTagId('');
                      setMine(false);
                    }
                  : undefined
              }
              className="py-8"
            />
          </li>
        )}
        {chats.map((c, index) => {
          const name = c.contactName ?? c.phone ?? 'Unknown contact';
          const active = selectedId === c.id;
          return (
            <li key={c.id} data-flip-id={c.id} className={STAGGER_CLASS} style={staggerStyle(index)}>
              <button
                onClick={() => onSelect(c.id)}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'relative isolate flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors',
                  active ? 'bg-primary-soft' : 'hover:bg-accent',
                )}
                data-testid="conversation-row"
              >
                <LiveHighlight watch={c.lastActivityAt} />
                <span
                  aria-hidden
                  className={cn(
                    'grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-sm font-semibold',
                    active ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground',
                  )}
                >
                  {initials(name)}
                </span>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="flex items-center justify-between gap-2">
                    <span className={cn('truncate text-sm', c.unread > 0 ? 'font-semibold' : 'font-medium')}>{name}</span>
                    <span className={cn('shrink-0 text-[11px] tabular-nums', c.unread > 0 ? 'font-medium text-primary' : 'text-muted-foreground')}>
                      {chatTime(c.lastActivityAt)}
                    </span>
                  </span>
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs text-muted-foreground">{c.lastMessagePreview ?? ' '}</span>
                    {c.unread > 0 && (
                      <span
                        className="shrink-0 rounded-full bg-marigold px-1.5 py-0.5 text-[11px] font-semibold leading-none text-marigold-foreground tabular-nums"
                        aria-label={`${c.unread} unread`}
                      >
                        {c.unread >= 99 ? '99+' : c.unread}
                      </span>
                    )}
                  </span>
                  {(c.state === 'INTERVENED' && c.intervenedBy) || c.blocked ? (
                    <span className="truncate text-[11px] text-muted-foreground">{c.blocked ? 'Blocked' : `Taken by ${c.intervenedBy?.name}`}</span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
        {list.hasNextPage && (
          <li className="p-2 text-center">
            <Button variant="ghost" size="sm" onClick={() => void list.fetchNextPage()} disabled={list.isFetchingNextPage}>
              {list.isFetchingNextPage ? 'Loading more chats…' : 'Load more'}
            </Button>
          </li>
        )}
      </ul>
    </div>
  );
}
