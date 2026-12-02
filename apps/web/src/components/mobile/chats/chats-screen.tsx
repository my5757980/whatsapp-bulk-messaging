'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { RowsSkeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { STAGGER_CLASS, staggerStyle } from '@/lib/design/motion';
import { api } from '@/lib/api-client';
import { appPath, useAppNavigate } from '@/lib/app/navigate';
import { CHAT_LIST_TABS, chatListFilters, chatTime, useConversations, useInboxNumbers, type ChatListTab } from '@/lib/inbox-queries';
import { queryKeys } from '@/lib/query';
import { cn } from '@/lib/utils';
import { ScreenHeader } from '../screen-header';

/**
 * Chats on the phone (US2, T025): the 002 tabs, counts, search and filters, sized for one hand.
 * Phones are masked by role by the api; rows open the chat without a page load.
 */
export function ChatsScreen() {
  const queryClient = useQueryClient();
  const navigate = useAppNavigate();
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
  const filtered = Boolean(numberId || tagId || mine);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ScreenHeader
        title="Chats"
        actions={
          <>
            <Sheet>
              <SheetTrigger asChild>
                <button type="button" aria-label="Filters" className={cn('relative flex h-11 w-11 items-center justify-center rounded-full hover:bg-accent', filtered && 'text-primary')}>
                  <SlidersHorizontal className="h-5 w-5" />
                </button>
              </SheetTrigger>
              <SheetContent title="Filter chats">
                {(numbers.data?.length ?? 0) > 1 && (
                  <NativeSelect aria-label="Filter by number" className="min-h-11" value={numberId} onChange={(e) => setNumberId(e.target.value)}>
                    <option value="">All numbers</option>
                    {numbers.data?.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.label}
                      </option>
                    ))}
                  </NativeSelect>
                )}
                <NativeSelect aria-label="Filter by tag" className="min-h-11" value={tagId} onChange={(e) => setTagId(e.target.value)}>
                  <option value="">All tags</option>
                  {tags.data?.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </NativeSelect>
                <label className="flex min-h-11 items-center gap-3 text-sm">
                  <input type="checkbox" className="h-5 w-5" checked={mine} onChange={(e) => setMine(e.target.checked)} />
                  Only my chats
                </label>
              </SheetContent>
            </Sheet>
            <button
              type="button"
              aria-label="Refresh"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-accent"
              onClick={() => void queryClient.invalidateQueries({ queryKey: queryKeys.inboxLists })}
            >
              <RefreshCw className={cn('h-5 w-5', list.isFetching && 'animate-spin')} />
            </button>
          </>
        }
      />
      <div className="grid shrink-0 gap-2 border-b p-3">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 [contain:inline-size]" role="tablist" aria-label="Chat lists">
          {CHAT_LIST_TABS.map((t) => (
            <button
              key={t.tab}
              role="tab"
              type="button"
              aria-selected={tab === t.tab}
              onClick={() => setTab(t.tab)}
              className={cn('min-h-11 shrink-0 rounded-full border px-3 text-sm', tab === t.tab ? 'border-primary bg-primary/10 font-medium' : 'text-muted-foreground')}
            >
              {t.label}
              {counts && <span className="ml-1 text-muted-foreground">({counts[t.tab]})</span>}
            </button>
          ))}
        </div>
        <Input className="min-h-11" placeholder="Search name or number" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search chats" />
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto" data-testid="conversation-list">
        {list.isLoading && (
          <li>
            <RowsSkeleton rows={6} label="Loading chats" />
          </li>
        )}
        {!list.isLoading && chats.length === 0 && (
          <li>
            <EmptyState
              art="chats"
              variant={filtered || q ? 'nothing-found' : 'empty'}
              title="No chats here."
              description={filtered || q ? 'No chat matches these filters.' : 'New chats from customers show here.'}
              onClearFilters={
                filtered || q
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
        {chats.map((c, index) => (
          <li key={c.id} className={STAGGER_CLASS} style={staggerStyle(index)}>
            <button
              type="button"
              onClick={() => navigate(appPath('chats', c.id))}
              className="grid min-h-16 w-full gap-0.5 border-b px-4 py-2 text-left active:bg-accent"
              data-testid="conversation-row"
            >
              <span className="flex items-center justify-between gap-2">
                <span className={cn('truncate', c.unread > 0 && 'font-semibold')}>{c.contactName ?? c.phone ?? 'Unknown contact'}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{chatTime(c.lastActivityAt)}</span>
              </span>
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-sm text-muted-foreground">{c.lastMessagePreview ?? ' '}</span>
                {c.unread > 0 && (
                  <span className="shrink-0 rounded-full bg-marigold px-1.5 py-0.5 text-[11px] font-semibold leading-none text-marigold-foreground tabular-nums" aria-label={`${c.unread} unread`}>
                    {c.unread >= 99 ? '99+' : c.unread}
                  </span>
                )}
              </span>
              {(c.state === 'INTERVENED' && c.intervenedBy) || c.blocked ? (
                <span className="text-xs text-muted-foreground">{c.blocked ? 'Blocked' : `Taken by ${c.intervenedBy?.name}`}</span>
              ) : null}
            </button>
          </li>
        ))}
        {list.hasNextPage && (
          <li className="p-2 text-center">
            <Button variant="ghost" className="min-h-11" onClick={() => void list.fetchNextPage()} disabled={list.isFetchingNextPage}>
              {list.isFetchingNextPage ? 'Loading more chats…' : 'Load more'}
            </Button>
          </li>
        )}
      </ul>
    </div>
  );
}
