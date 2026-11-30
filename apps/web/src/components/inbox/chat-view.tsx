'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowLeft, UserRound } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/ui/status-badge';
import { toast } from '@/components/ui/toaster';
import { api, ApiError } from '@/lib/api-client';
import { Can } from '@/lib/permissions';
import { AdReferralCard } from '@/components/inbox/ad-referral-card';
import { useChatDetail, useChatTimeline, useMarkRead } from '@/lib/inbox-queries';
import { STATE_LABEL, type ConversationDetail, type ConversationSummary } from '@/lib/inbox-types';
import { initials } from '@/lib/initials';
import { queryKeys } from '@/lib/query';
import { ChatItemView } from './chat-item-view';
import { Composer } from './composer';
import { AiAgentBanner } from './ai-banner';
import { FlowSessionBanner, StartFlowButton } from './flow-start';
import { TransferDialog } from './transfer-dialog';

/** The chat's shape while it loads: a header and a few bubbles on both sides. */
function ChatSkeleton() {
  return (
    <div className="flex h-full min-h-0 flex-col" role="status" aria-busy="true">
      <span className="sr-only">Loading the chat</span>
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <Skeleton className="h-9 w-9 rounded-full" />
        <div className="grid flex-1 gap-2">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-3 w-28" />
        </div>
      </div>
      <div className="grid flex-1 content-start gap-3 bg-muted/40 p-4">
        {['w-2/3', 'ml-auto w-1/2', 'w-1/2', 'ml-auto w-3/5'].map((width, i) => (
          <Skeleton key={i} className={`h-12 rounded-2xl ${width}`} />
        ))}
      </div>
    </div>
  );
}

/**
 * One chat (002 US1; feature 012, T034): the header with the chat's state and actions, the timeline and
 * the composer. On phones the header leads back to the list and on to the contact (the page's panes).
 */
export function ChatView({
  id,
  meId,
  canMonitor,
  onBack,
  onShowContact,
}: {
  id: string;
  meId: string;
  canMonitor: boolean;
  onBack?: () => void;
  onShowContact?: () => void;
}) {
  const queryClient = useQueryClient();
  const bottom = useRef<HTMLDivElement>(null);

  const detail = useChatDetail(id);
  const timeline = useChatTimeline(id);

  // Pages arrive newest first; show the oldest at the top.
  const items = useMemo(() => (timeline.data?.pages.flatMap((p) => p.items) ?? []).slice().reverse(), [timeline.data]);
  const newestId = items.at(-1)?.id;
  // The messages there when the chat opened. Anything after the last of them arrived live and gets the
  // highlight (T061); earlier pages load above them and do not.
  const opened = useRef<Set<string> | null>(null);
  if (opened.current === null && timeline.data) opened.current = new Set(items.map((item) => item.id));
  const lastOpened = opened.current ? items.findLastIndex((item) => opened.current?.has(item.id)) : items.length;
  useMarkRead(id, newestId);

  // Follow new messages only while the member is at the bottom (or sent the message); someone reading
  // earlier messages keeps their place and gets a "new messages" button instead (T061).
  const atBottom = useRef(true);
  const [below, setBelow] = useState(0);
  useEffect(() => {
    const newest = items.at(-1);
    if (!newest) return;
    if (atBottom.current || newest.sentBy?.id === meId) {
      // A block body: scrollIntoView() returns a Promise in recent browsers, and an effect may only return a cleanup function.
      bottom.current?.scrollIntoView({ block: 'end' });
      setBelow(0);
    } else {
      setBelow((n) => n + 1);
    }
    // Only a new newest message moves the timeline.
  }, [newestId]);
  const toBottom = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    bottom.current?.scrollIntoView({ block: 'end', behavior: reduce ? 'auto' : 'smooth' });
    setBelow(0);
  };

  const refresh = (summary?: ConversationSummary) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.inboxConversation(id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.inboxLists });
    if (summary) queryClient.setQueryData<ConversationDetail>(queryKeys.inboxConversation(id), (old) => (old ? { ...old, ...summary } : old));
  };
  const act = useMutation({
    mutationFn: (action: 'intervene' | 'resolve') => api<ConversationSummary>(`/inbox/conversations/${id}/${action}`, { method: 'POST' }),
    onSuccess: (summary) => refresh(summary),
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'That did not work; please try again');
      refresh();
    },
  });

  if (detail.isLoading) return <ChatSkeleton />;
  // A failed background refetch keeps the chat on screen; a chat that never loaded, or that the
  // member may no longer see (404, e.g. another agent took it), is unavailable.
  const lostAccess = detail.error instanceof ApiError && detail.error.status === 404;
  if (!detail.data || lostAccess) {
    return (
      <div className="flex h-full flex-col">
        {onBack && (
          <div className="border-b px-2 py-2 @2xl:hidden">
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back to chats
            </Button>
          </div>
        )}
        <EmptyState variant="no-access" title="This chat is not available to you." description="Another member may have taken it, or it moved out of your lists." />
      </div>
    );
  }
  const chat = detail.data;
  const mine = chat.state === 'INTERVENED' && chat.intervenedBy?.id === meId;
  const canClose = chat.state === 'INTERVENED' && (mine || canMonitor);
  const name = chat.contactName ?? chat.phone ?? 'Unknown contact';
  const stateLabel = `${chat.inHistory ? 'Past chat' : STATE_LABEL[chat.state]}${
    chat.state === 'INTERVENED' && chat.intervenedBy ? ` · ${mine ? 'you' : chat.intervenedBy.name}` : ''
  }`;

  return (
    <section className="flex h-full min-h-0 flex-col" aria-label="Chat">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-card px-3 py-2.5 sm:px-4">
        {onBack && (
          <Button variant="ghost" size="icon" className="-ml-1 @2xl:hidden" onClick={onBack} aria-label="Back to chats">
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </Button>
        )}
        <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-soft font-display text-sm font-semibold text-primary-soft-foreground">
          {initials(name)}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold">{name}</h2>
          <p className="truncate text-xs text-muted-foreground">
            {chat.contactName && chat.phone ? `${chat.phone} · ` : ''}
            {chat.numberLabel}
          </p>
        </div>
        {onShowContact && (
          <Button variant="ghost" size="icon" className="@[60rem]:hidden" onClick={onShowContact} aria-label="Contact details">
            <UserRound className="h-5 w-5" aria-hidden />
          </Button>
        )}
        <div className="flex w-full flex-wrap items-center gap-2 @[36rem]:w-auto">
          <StatusBadge domain="chat" value={chat.inHistory ? 'HISTORY' : chat.state} label={stateLabel} />
          {!chat.inHistory && (
            <Can permission="inbox.reply">
              <StartFlowButton chatId={chat.id} disabled={chat.state === 'INTERVENED' && !mine} />
            </Can>
          )}
          {chat.state !== 'INTERVENED' && (
            <Button size="sm" onClick={() => act.mutate('intervene')} disabled={act.isPending}>
              Take chat
            </Button>
          )}
          {canClose && <TransferDialog chatId={chat.id} ownerId={chat.intervenedBy?.id ?? null} />}
          {canClose && (
            <Button size="sm" variant="outline" onClick={() => act.mutate('resolve')} disabled={act.isPending}>
              Close chat
            </Button>
          )}
        </div>
      </header>
      {chat.adChat ? <AdReferralCard adChat={chat.adChat} /> : null}

      <div
        className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain bg-muted/40 bg-[radial-gradient(circle_at_1px_1px,var(--color-border)_1px,transparent_0)] [background-size:22px_22px] p-3 sm:p-4"
        data-testid="timeline"
        onScroll={(event) => {
          const box = event.currentTarget;
          atBottom.current = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
          if (atBottom.current) setBelow(0);
        }}
      >
        {timeline.hasNextPage && (
          <div className="flex justify-center">
            <Button variant="ghost" size="sm" onClick={() => void timeline.fetchNextPage()} disabled={timeline.isFetchingNextPage}>
              {timeline.isFetchingNextPage ? 'Loading earlier messages…' : 'Load earlier messages'}
            </Button>
          </div>
        )}
        {items.map((item, index) => (
          <ChatItemView key={item.id} item={item} fresh={index > lastOpened} />
        ))}
        {below > 0 && (
          <div className="pointer-events-none sticky bottom-1 flex justify-center">
            <Button size="sm" className="pointer-events-auto rounded-full shadow-raised" onClick={toBottom} data-testid="new-messages">
              <ArrowDown className="h-4 w-4" aria-hidden />
              {below === 1 ? 'New message' : `${below} new messages`}
            </Button>
          </div>
        )}
        <div ref={bottom} />
      </div>

      <FlowSessionBanner chatId={chat.id} refreshKey={`${newestId ?? ''}:${chat.state}`} />
      <AiAgentBanner chatId={chat.id} refreshKey={`${newestId ?? ''}:${chat.state}`} />
      <Composer chat={chat} meId={meId} />
    </section>
  );
}
