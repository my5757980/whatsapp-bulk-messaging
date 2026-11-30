'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { EllipsisVertical } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AiAgentBanner } from '@/components/inbox/ai-banner';
import { ChatItemView } from '@/components/inbox/chat-item-view';
import { FlowSessionBanner } from '@/components/inbox/flow-start';
import { ProfilePanel } from '@/components/inbox/profile-panel';
import { TransferDialog } from '@/components/inbox/transfer-dialog';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toaster';
import { RowsSkeleton } from '@/components/ui/skeleton';
import { api, ApiError } from '@/lib/api-client';
import { OFFLINE_REASON, useOnline } from '@/lib/app/online';
import { timeLeft, useChatDetail, useChatTimeline, useMarkRead } from '@/lib/inbox-queries';
import { STATE_LABEL, type ConversationDetail, type ConversationSummary } from '@/lib/inbox-types';
import { usePermissions } from '@/lib/permissions';
import { queryKeys } from '@/lib/query';
import { ScreenHeader } from '../screen-header';
import { ComposerBar } from './composer-bar';

function useNow(everyMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(timer);
  }, [everyMs]);
  return now;
}

/**
 * A chat on the phone (US2, T026): the history with older messages on demand, the reply window
 * countdown, the composer, and take over, transfer, resolve and the profile in sheets. The live
 * event stream keeps it current (FR-008); the 002 rules apply on the server.
 */
export function ChatScreen({ id, meId }: { id: string; meId: string }) {
  const queryClient = useQueryClient();
  const online = useOnline();
  const { can } = usePermissions();
  const detail = useChatDetail(id);
  const timeline = useChatTimeline(id);
  const bottom = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const now = useNow(30_000);

  // Pages arrive newest first; show the oldest at the top.
  const items = useMemo(() => (timeline.data?.pages.flatMap((p) => p.items) ?? []).slice().reverse(), [timeline.data]);
  const newestId = items.at(-1)?.id;
  useMarkRead(id, newestId);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' });
  }, [newestId]);

  const refresh = (summary?: ConversationSummary) => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.inboxConversation(id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.inboxLists });
    if (summary) queryClient.setQueryData<ConversationDetail>(queryKeys.inboxConversation(id), (old) => (old ? { ...old, ...summary } : old));
  };
  const act = useMutation({
    mutationFn: (action: 'intervene' | 'resolve') => api<ConversationSummary>(`/inbox/conversations/${id}/${action}`, { method: 'POST' }),
    onSuccess: (summary) => {
      setMenuOpen(false);
      refresh(summary);
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'That did not work; please try again');
      refresh();
    },
  });

  if (detail.isLoading) return <RowsSkeleton rows={4} label="Loading the chat" />;
  // A chat the member may no longer see (taken by another agent, rules changed) is unavailable.
  const lostAccess = detail.error instanceof ApiError && (detail.error.status === 404 || detail.error.status === 403);
  if (!detail.data || lostAccess) {
    return (
      <div className="flex h-full flex-col">
        <ScreenHeader title="Chat" back="/m/chats" />
        <p role="status" className="p-4 text-sm text-muted-foreground">
          This chat is not available.
        </p>
      </div>
    );
  }

  const chat = detail.data;
  const mine = chat.state === 'INTERVENED' && chat.intervenedBy?.id === meId;
  const canClose = chat.state === 'INTERVENED' && (mine || can('inbox.monitor'));
  const left = chat.inHistory ? null : timeLeft(chat.windowEndsAt, now);
  const owner = chat.state === 'INTERVENED' && chat.intervenedBy ? (mine ? 'you' : chat.intervenedBy.name) : null;
  const subtitle = [chat.inHistory ? 'Past chat' : STATE_LABEL[chat.state], owner, left ? `window ${left}` : null].filter(Boolean).join(' · ');

  return (
    <section className="flex h-full min-h-0 flex-col" aria-label="Chat">
      <ScreenHeader
        back="/m/chats"
        title={chat.contactName ?? chat.phone ?? 'Unknown contact'}
        subtitle={subtitle}
        actions={
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <button type="button" aria-label="Chat actions" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-accent">
                <EllipsisVertical className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent title="Chat actions">
              {!online && <p className="text-sm text-muted-foreground">{OFFLINE_REASON}</p>}
              {chat.state !== 'INTERVENED' && can('inbox.reply') && (
                <Button className="min-h-11 w-full" onClick={() => act.mutate('intervene')} disabled={act.isPending || !online}>
                  Take chat
                </Button>
              )}
              {canClose && online && (
                <div className="grid [&_button]:min-h-11 [&_button]:w-full">
                  {/* Like taking or closing the chat, a transfer closes the actions sheet. */}
                  <TransferDialog chatId={chat.id} ownerId={chat.intervenedBy?.id ?? null} onDone={() => setMenuOpen(false)} />
                </div>
              )}
              {canClose && (
                <Button variant="outline" className="min-h-11 w-full" onClick={() => act.mutate('resolve')} disabled={act.isPending || !online}>
                  Close chat
                </Button>
              )}
              <Button
                variant="outline"
                className="min-h-11 w-full"
                onClick={() => {
                  setMenuOpen(false);
                  setProfileOpen(true);
                }}
              >
                Contact profile
              </Button>
              <a href={`/inbox?c=${chat.id}`} className="flex min-h-11 items-center justify-center text-sm text-muted-foreground underline">
                Open on the full page
              </a>
            </SheetContent>
          </Sheet>
        }
      />

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-muted/30 p-3" data-testid="timeline">
        {timeline.hasNextPage && (
          <div className="flex justify-center">
            <Button variant="ghost" className="min-h-11" onClick={() => void timeline.fetchNextPage()} disabled={timeline.isFetchingNextPage}>
              {timeline.isFetchingNextPage ? 'Loading earlier messages…' : 'Load earlier messages'}
            </Button>
          </div>
        )}
        {items.map((item) => (
          <ChatItemView key={item.id} item={item} />
        ))}
        <div ref={bottom} />
      </div>

      <FlowSessionBanner chatId={chat.id} refreshKey={`${newestId ?? ''}:${chat.state}`} />
      <AiAgentBanner chatId={chat.id} refreshKey={`${newestId ?? ''}:${chat.state}`} />
      <ComposerBar chat={chat} meId={meId} />

      <Sheet open={profileOpen} onOpenChange={setProfileOpen}>
        <SheetContent title="Contact">
          <ProfilePanel id={chat.id} variant="sheet" />
        </SheetContent>
      </Sheet>
    </section>
  );
}
