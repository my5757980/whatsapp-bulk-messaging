'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { idbRequest, STORE_DRAFTS } from './persist';

// Feature 011 (research R4): each chat's unsent text, kept on the phone in the member's database, so
// it survives closing the app, a lost connection, an expired session and an update.

interface StoredDraft {
  text: string;
  updatedAt: number;
}

export async function loadDraft(userId: string, conversationId: string): Promise<string> {
  try {
    const stored = await idbRequest<StoredDraft | undefined>(userId, STORE_DRAFTS, 'readonly', (objects) => objects.get(conversationId));
    return stored?.text ?? '';
  } catch {
    return '';
  }
}

export async function saveDraft(userId: string, conversationId: string, text: string): Promise<void> {
  try {
    if (text) await idbRequest(userId, STORE_DRAFTS, 'readwrite', (objects) => objects.put({ text, updatedAt: Date.now() } satisfies StoredDraft, conversationId));
    else await idbRequest(userId, STORE_DRAFTS, 'readwrite', (objects) => objects.delete(conversationId));
  } catch {
    // Storage unavailable: the draft lives until the screen closes.
  }
}

/** The draft of one chat: loaded from the phone, saved shortly after each change and when leaving. */
export function useDraft(userId: string | null, conversationId: string) {
  const [text, setTextState] = useState('');
  const [loaded, setLoaded] = useState(false);
  const pending = useRef<{ timer: number; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setTextState('');
    setLoaded(!userId);
    if (userId) {
      void loadDraft(userId, conversationId).then((stored) => {
        if (cancelled) return;
        setTextState((current) => current || stored);
        setLoaded(true);
      });
    }
    return () => {
      cancelled = true;
      // Leaving the chat saves at once.
      if (pending.current && userId) {
        window.clearTimeout(pending.current.timer);
        void saveDraft(userId, conversationId, pending.current.text);
        pending.current = null;
      }
    };
  }, [userId, conversationId]);

  const setText = useCallback(
    (next: string) => {
      setTextState(next);
      if (!userId) return;
      if (pending.current) window.clearTimeout(pending.current.timer);
      const timer = window.setTimeout(() => {
        pending.current = null;
        void saveDraft(userId, conversationId, next);
      }, 400);
      pending.current = { timer, text: next };
    },
    [userId, conversationId],
  );

  const clear = useCallback(() => {
    if (pending.current) window.clearTimeout(pending.current.timer);
    pending.current = null;
    setTextState('');
    if (userId) void saveDraft(userId, conversationId, '');
  }, [userId, conversationId]);

  return { text, setText, clear, loaded };
}
