'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Lock, SendHorizontal } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { InsertGlobalAttribute, insertAtCursor } from '@/components/settings/insert-global-attribute';
import { Button } from '@/components/ui/button';
import { Can } from '@/lib/permissions';
import { toast } from '@/components/ui/toaster';
import { api, ApiError } from '@/lib/api-client';
import type { ChatItem, ConversationDetail } from '@/lib/inbox-types';
import { queryKeys } from '@/lib/query';
import { cn } from '@/lib/utils';
import { COMPOSER_CONTAINER } from './composer-tool';
import { MediaPicker } from './media-picker';
import { NoteComposer } from './note-composer';
import { SavedReplyPicker } from './saved-reply-picker';
import { PaymentRequestDialog } from './payment-request-dialog';
import { FormSender } from './form-sender';
import { ProductPicker } from './product-picker';
import { TemplateSender } from './template-sender';

export const MAX_REPLY_LENGTH = 4096;

/** "5h 12m" until the 24-hour window closes; refreshed every 30 s. */
function useTimeLeft(windowEndsAt: string | null): string | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  if (!windowEndsAt) return null;
  const ms = new Date(windowEndsAt).getTime() - now;
  if (ms <= 0) return null;
  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.floor((ms % 3_600_000) / 60_000);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/**
 * The box under a chat: a reply to the customer, or an internal note for the team (T095). Notes
 * work even when replies are locked (closed window, or a chat another member took).
 * Feature 012 (T034): it is its own container, so its toolbar wraps and turns to icons by its own width
 * (the chat pane's), never by the screen's.
 */
export function Composer(props: { chat: ConversationDetail; meId: string; onSent?: (item: ChatItem) => void }) {
  const [mode, setMode] = useState<'reply' | 'note'>('reply');
  return (
    <div className={cn(COMPOSER_CONTAINER, 'border-t bg-card')}>
      <Can permission="inbox.reply">
        <div className="flex gap-1 px-3 pt-2" role="tablist" aria-label="Write">
          {(['reply', 'note'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-medium transition-colors max-lg:min-h-11 max-lg:px-4',
                mode === m ? 'bg-primary-soft text-primary-soft-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              {m === 'reply' ? 'Reply' : 'Note'}
            </button>
          ))}
        </div>
      </Can>
      {mode === 'note' ? <NoteComposer chat={props.chat} /> : <ReplyComposer {...props} />}
    </div>
  );
}

/**
 * Reply box (T036, T066): text up to 4096 characters (emoji from the system picker), saved
 * replies by typing "/", and files from the computer or the media library. The queued message
 * shows at once; ticks follow from live events. A failed send keeps the draft.
 */
function ReplyComposer({
  chat,
  meId,
  onSent,
}: {
  chat: ConversationDetail;
  meId: string;
  onSent?: (item: ChatItem) => void;
}) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const timeLeft = useTimeLeft(chat.windowEndsAt);

  const send = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      api<ChatItem>(`/inbox/conversations/${chat.id}/messages`, {
        method: 'POST',
        json: body,
      }),
    onSuccess: (item) => {
      setDraft('');
      onSent?.(item);
      void queryClient.invalidateQueries({ queryKey: queryKeys.inboxItems(chat.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.inboxConversation(chat.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.inboxLists });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'The reply could not be sent');
      if (error instanceof ApiError && error.code === 'WINDOW_CLOSED')
        void queryClient.invalidateQueries({ queryKey: queryKeys.inboxConversation(chat.id) });
    },
  });

  // "/" at the start of the box opens the saved replies instead of sending text.
  const picking = draft.startsWith('/');
  const submit = () => {
    const text = draft.trim();
    if (!text || picking || send.isPending) return;
    send.mutate({ type: 'text', text });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  // Templates work in Past chats too; a chat another member took stays theirs.
  const mayAct = chat.state !== 'INTERVENED' || chat.intervenedBy?.id === meId;
  if (chat.inHistory) {
    return (
      <div
        className="flex flex-wrap items-center justify-between gap-3 bg-muted/60 p-4 text-sm text-muted-foreground"
        data-testid="window-closed"
      >
        <span className="flex min-w-0 flex-1 basis-64 gap-2">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>The 24-hour reply window has closed. Free replies are locked until the customer writes
          again; a template can restart the conversation.</span>
        </span>
        {mayAct && (
          <span className="flex flex-wrap gap-2">
            <PaymentRequestDialog chat={chat} />
            <TemplateSender chat={chat} />
          </span>
        )}
      </div>
    );
  }
  if (!chat.canReply) {
    return (
      <div className="bg-muted/60 p-4 text-sm text-muted-foreground">
        {chat.state === 'INTERVENED' && chat.intervenedBy
          ? `${chat.intervenedBy.name} has taken this chat.`
          : 'You cannot reply in this chat right now.'}
      </div>
    );
  }

  return (
    <form
      className="grid gap-2 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {picking && (
        <SavedReplyPicker
          query={draft.slice(1)}
          onSend={(reply, params) => send.mutate({ type: 'canned', cannedMessageId: reply.id, params })}
          onClose={() => setDraft('')}
        />
      )}
      <textarea
        ref={box}
        aria-label="Reply"
        className="max-h-60 min-h-[72px] w-full resize-y rounded-lg border border-input bg-card px-3 py-2 text-base shadow-press transition-[border-color,box-shadow] duration-(--dur-fast) placeholder:text-muted-foreground hover:border-foreground/45 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/15 md:text-sm"
        placeholder='Type a reply… ("/" for saved replies, Enter to send, Shift+Enter for a new line)'
        maxLength={MAX_REPLY_LENGTH}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
      />
      {/* Feature 013 (US6): the reply tools sit quietly in one row (no boxes until hovered); Send stays the
          only filled button. */}
      <div role="group" aria-label="Reply tools" className="flex flex-wrap items-center gap-0.5 [&_button:not(.composer-send)]:border-transparent [&_button:not(.composer-send)]:bg-transparent [&_button:not(.composer-send)]:text-muted-foreground [&_button:not(.composer-send)]:shadow-none [&_button:not(.composer-send):hover]:bg-mist [&_button:not(.composer-send):hover]:text-foreground">
        {/* Feature 010 (US3): inserts the current value of a global attribute. */}
        <InsertGlobalAttribute disabled={send.isPending} onInsert={(g) => setDraft((d) => insertAtCursor(box.current, d, g.value).slice(0, MAX_REPLY_LENGTH))} />
        <MediaPicker disabled={send.isPending} onSend={(item, caption) => send.mutate({ type: 'media', mediaAssetId: item.id, ...(caption.trim() ? { text: caption.trim() } : {}) })} />
        <PaymentRequestDialog chat={chat} />
        <ProductPicker chat={chat} />
        <FormSender chat={chat} />
        <TemplateSender chat={chat} variant="outline" />
        <Button type="submit" size="sm" className="composer-send ml-auto px-4" disabled={!draft.trim() || picking || send.isPending}>
          <SendHorizontal className="h-4 w-4" aria-hidden />
          {send.isPending ? 'Sending…' : 'Send'}
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>{timeLeft ? `Reply window closes in ${timeLeft}` : 'Reply window closing'}</span>
        <span className="tabular-nums">
          {draft.length}/{MAX_REPLY_LENGTH}
        </span>
      </div>
    </form>
  );
}
