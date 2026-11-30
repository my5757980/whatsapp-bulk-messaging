'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, MessageSquareText, Paperclip, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MediaPicker, mediaLibraryKey, uploadToLibrary } from '@/components/inbox/media-picker';
import { NoteComposer } from '@/components/inbox/note-composer';
import { SavedReplyPicker } from '@/components/inbox/saved-reply-picker';
import { TemplateSender } from '@/components/inbox/template-sender';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toaster';
import { api, ApiError } from '@/lib/api-client';
import { useDraft } from '@/lib/app/drafts';
import { OFFLINE_REASON, useOnline } from '@/lib/app/online';
import { noteTyping } from '@/lib/app/sw-client';
import { timeLeft } from '@/lib/inbox-queries';
import type { ChatItem, ConversationDetail } from '@/lib/inbox-types';
import { usePermissions } from '@/lib/permissions';
import { queryKeys } from '@/lib/query';
import { cn } from '@/lib/utils';

const MAX_REPLY_LENGTH = 4096;

type SendBody = Record<string, unknown> & { clientId: string };

/**
 * The phone composer (US2 T027, US4 T041): text with "/" for saved replies, a photo from the camera,
 * a file from the phone or the media library, templates, and notes. It sits above the keyboard because
 * the app's frame follows the visible viewport (resizes-content). The 002 checks and limits apply.
 * The draft stays on the phone (offline, after an expired session, across updates); every message has
 * one client id, so a retry after a dropped connection is never sent twice (FR-019).
 */
export function ComposerBar({ chat, meId }: { chat: ConversationDetail; meId: string }) {
  const { can } = usePermissions();
  const [mode, setMode] = useState<'reply' | 'note'>('reply');
  return (
    <div className="shrink-0 border-t bg-background pb-[env(safe-area-inset-bottom)]" data-testid="composer">
      {can('inbox.reply') && (
        <div className="flex gap-1 px-3 pt-2" role="tablist" aria-label="Write">
          {(['reply', 'note'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={cn('min-h-11 min-w-11 rounded-full px-3 text-xs', mode === m ? 'bg-accent font-medium' : 'text-muted-foreground')}
            >
              {m === 'reply' ? 'Reply' : 'Note'}
            </button>
          ))}
        </div>
      )}
      {mode === 'note' ? <NoteComposer chat={chat} /> : <PhoneReply chat={chat} meId={meId} />}
    </div>
  );
}

function PhoneReply({ chat, meId }: { chat: ConversationDetail; meId: string }) {
  const queryClient = useQueryClient();
  const online = useOnline();
  const draft = useDraft(meId, chat.id);
  const [attachOpen, setAttachOpen] = useState(false);
  // A send that got no answer (the connection dropped): shown as not sent, retried with the same id.
  const [unsent, setUnsent] = useState<SendBody | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.inboxItems(chat.id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.inboxConversation(chat.id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.inboxLists });
  };
  const send = useMutation({
    // Fails at once offline instead of waiting to be sent later: the app has no offline queue (R4).
    networkMode: 'always',
    mutationFn: (body: SendBody) => api<ChatItem>(`/inbox/conversations/${chat.id}/messages`, { method: 'POST', json: body }),
    onSuccess: (_item, body) => {
      setUnsent(null);
      if (body.type !== 'media') draft.clear();
      refresh();
    },
    onError: (error, body) => {
      if (!(error instanceof ApiError)) {
        setUnsent(body);
        return;
      }
      toast.error(error.message || 'The reply could not be sent');
      if (error.code === 'WINDOW_CLOSED') void queryClient.invalidateQueries({ queryKey: queryKeys.inboxConversation(chat.id) });
    },
  });
  const sendNew = (body: Record<string, unknown>) => send.mutate({ ...body, clientId: crypto.randomUUID() });
  // A photo from the camera goes to the media library first, as files from the phone do (002).
  const photo = useMutation({
    mutationFn: (file: File) => uploadToLibrary(file),
    onSuccess: (item) => {
      void queryClient.invalidateQueries({ queryKey: mediaLibraryKey });
      sendNew({ type: 'media', mediaAssetId: item.id });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'The photo could not be sent'),
  });

  const picking = draft.text.startsWith('/');
  const busy = send.isPending || photo.isPending;
  const submit = () => {
    const text = draft.text.trim();
    if (!text || picking || busy || !online) return;
    sendNew({ type: 'text', text });
  };

  // Templates work in Past chats too; a chat another member took stays theirs.
  const mayAct = chat.state !== 'INTERVENED' || chat.intervenedBy?.id === meId;
  if (chat.inHistory) {
    return (
      <div className="grid gap-3 p-3 text-sm text-muted-foreground" data-testid="window-closed">
        <span>🔒 The 24-hour reply window has closed. Free replies are locked until the customer writes again; a template can restart the conversation.</span>
        {mayAct && (online ? (
          <div className="[&_button]:min-h-11 [&_button]:w-full">
            <TemplateSender chat={chat} />
          </div>
        ) : (
          <span>{OFFLINE_REASON}</span>
        ))}
      </div>
    );
  }
  if (!chat.canReply) {
    return (
      <div className="p-3 text-sm text-muted-foreground">
        {chat.state === 'INTERVENED' && chat.intervenedBy ? `${chat.intervenedBy.name} has taken this chat.` : 'You cannot reply in this chat right now.'}
      </div>
    );
  }
  const left = timeLeft(chat.windowEndsAt, now);

  return (
    <form
      className="grid gap-1.5 p-2"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {unsent && (
        <div role="status" data-testid="send-failed" className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-destructive/10 px-3 py-2 text-sm">
          <span>Not sent: the connection dropped.</span>
          <span className="flex gap-2">
            <Button type="button" size="sm" variant="outline" className="min-h-11" disabled={send.isPending} onClick={() => send.mutate(unsent)}>
              Retry
            </Button>
            <Button type="button" size="sm" variant="ghost" className="min-h-11" onClick={() => setUnsent(null)}>
              Dismiss
            </Button>
          </span>
        </div>
      )}
      {picking && (
        <div className="max-h-60 overflow-y-auto">
          <SavedReplyPicker query={draft.text.slice(1)} onSend={(reply, params) => sendNew({ type: 'canned', cannedMessageId: reply.id, params })} onClose={() => draft.setText('')} />
        </div>
      )}
      <div className="flex items-end gap-1.5">
        <Sheet open={attachOpen} onOpenChange={setAttachOpen}>
          <SheetTrigger asChild>
            <button type="button" aria-label="Add to the message" disabled={busy || !online} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-accent disabled:opacity-50">
              <Paperclip className="h-5 w-5" />
            </button>
          </SheetTrigger>
          <SheetContent title="Add to the message">
            <button
              type="button"
              className="flex min-h-11 items-center gap-3 rounded-md border px-3 text-sm"
              onClick={() => {
                setAttachOpen(false);
                camera.current?.click();
              }}
            >
              <Camera className="h-5 w-5" aria-hidden /> Take a photo
            </button>
            <button
              type="button"
              className="flex min-h-11 items-center gap-3 rounded-md border px-3 text-sm"
              onClick={() => {
                setAttachOpen(false);
                draft.setText('/');
              }}
            >
              <MessageSquareText className="h-5 w-5" aria-hidden /> Saved replies
            </button>
            <div className="grid gap-2 [&_button]:min-h-11 [&_button]:w-full">
              <MediaPicker
                disabled={busy}
                onSend={(item, caption) => {
                  sendNew({ type: 'media', mediaAssetId: item.id, ...(caption.trim() ? { text: caption.trim() } : {}) });
                  setAttachOpen(false);
                }}
              />
              <TemplateSender chat={chat} variant="outline" />
            </div>
          </SheetContent>
        </Sheet>
        <input
          ref={camera}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          data-testid="camera-input"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) photo.mutate(file);
          }}
        />
        <textarea
          aria-label="Reply"
          rows={1}
          className="max-h-32 min-h-11 min-w-0 flex-1 resize-none rounded-2xl border bg-background px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder='Message ("/" for saved replies)'
          maxLength={MAX_REPLY_LENGTH}
          value={draft.text}
          onChange={(event) => {
            noteTyping();
            draft.setText(event.target.value);
          }}
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={!draft.text.trim() || picking || busy || !online}
          title={online ? undefined : OFFLINE_REASON}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground disabled:opacity-50"
        >
          <Send className="h-5 w-5" />
        </button>
      </div>
      <p className="px-2 text-xs text-muted-foreground" data-testid="composer-status">
        {!online ? OFFLINE_REASON : photo.isPending ? 'Sending the photo…' : left ? `Reply window closes in ${left}` : 'Reply window closing'}
      </p>
    </form>
  );
}
