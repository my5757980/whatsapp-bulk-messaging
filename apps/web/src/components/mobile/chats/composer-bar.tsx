'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Camera, MessageSquareText, Paperclip, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MediaPicker, mediaLibraryKey, uploadToLibrary } from '@/components/inbox/media-picker';
import { NoteComposer } from '@/components/inbox/note-composer';
import { SavedReplyPicker } from '@/components/inbox/saved-reply-picker';
import { TemplateSender } from '@/components/inbox/template-sender';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toaster';
import { api, ApiError } from '@/lib/api-client';
import { OFFLINE_REASON, useOnline } from '@/lib/app/online';
import { noteTyping } from '@/lib/app/sw-client';
import { timeLeft } from '@/lib/inbox-queries';
import type { ChatItem, ConversationDetail } from '@/lib/inbox-types';
import { usePermissions } from '@/lib/permissions';
import { queryKeys } from '@/lib/query';
import { cn } from '@/lib/utils';

const MAX_REPLY_LENGTH = 4096;

/**
 * The phone composer (US2, T027): text with "/" for saved replies, a photo from the camera, a file
 * from the phone or the media library, templates, and notes. It sits above the keyboard because the
 * app's frame follows the visible viewport (resizes-content). The 002 checks and limits apply.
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
              className={cn('min-h-9 rounded-full px-3 text-xs', mode === m ? 'bg-accent font-medium' : 'text-muted-foreground')}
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
  const [draft, setDraft] = useState('');
  const [attachOpen, setAttachOpen] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const sent = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.inboxItems(chat.id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.inboxConversation(chat.id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.inboxLists });
  };
  const send = useMutation({
    mutationFn: (body: Record<string, unknown>) => api<ChatItem>(`/inbox/conversations/${chat.id}/messages`, { method: 'POST', json: body }),
    onSuccess: (_item, body) => {
      if (body.type !== 'media') setDraft('');
      sent();
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : 'The reply could not be sent');
      if (error instanceof ApiError && error.code === 'WINDOW_CLOSED') void queryClient.invalidateQueries({ queryKey: queryKeys.inboxConversation(chat.id) });
    },
  });
  // A photo from the camera goes to the media library first, as files from the phone do (002).
  const photo = useMutation({
    mutationFn: (file: File) => uploadToLibrary(file),
    onSuccess: (item) => {
      void queryClient.invalidateQueries({ queryKey: mediaLibraryKey });
      send.mutate({ type: 'media', mediaAssetId: item.id });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'The photo could not be sent'),
  });

  const picking = draft.startsWith('/');
  const busy = send.isPending || photo.isPending;
  const submit = () => {
    const text = draft.trim();
    if (!text || picking || busy || !online) return;
    send.mutate({ type: 'text', text });
  };

  // Templates work in Past chats too; a chat another member took stays theirs.
  const mayAct = chat.state !== 'INTERVENED' || chat.intervenedBy?.id === meId;
  if (chat.inHistory) {
    return (
      <div className="grid gap-3 p-3 text-sm text-muted-foreground" data-testid="window-closed">
        <span>🔒 The 24-hour reply window has closed. Free replies are locked until the customer writes again; a template can restart the conversation.</span>
        {mayAct && (
          <div className="[&_button]:min-h-11 [&_button]:w-full">
            <TemplateSender chat={chat} />
          </div>
        )}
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
      {picking && (
        <div className="max-h-60 overflow-y-auto">
          <SavedReplyPicker query={draft.slice(1)} onSend={(reply, params) => send.mutate({ type: 'canned', cannedMessageId: reply.id, params })} onClose={() => setDraft('')} />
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
                setDraft('/');
              }}
            >
              <MessageSquareText className="h-5 w-5" aria-hidden /> Saved replies
            </button>
            <div className="grid gap-2 [&_button]:min-h-11 [&_button]:w-full">
              <MediaPicker
                disabled={busy}
                onSend={(item, caption) => {
                  send.mutate({ type: 'media', mediaAssetId: item.id, ...(caption.trim() ? { text: caption.trim() } : {}) });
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
          className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl border bg-background px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-ring"
          placeholder='Message ("/" for saved replies)'
          maxLength={MAX_REPLY_LENGTH}
          value={draft}
          onChange={(event) => {
            noteTyping();
            setDraft(event.target.value);
          }}
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={!draft.trim() || picking || busy || !online}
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
