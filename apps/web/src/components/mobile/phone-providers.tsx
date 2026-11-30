'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { APP_CACHE_MAX_AGE_MS } from '@wbm/shared';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createIdbPersister, deleteOtherMembersData, lastMember, rememberMember, shouldPersistQuery } from '@/lib/app/persist';
import { makeQueryClient } from '@/lib/query';
import { useMe } from '@/lib/session';
import { LoadingMark } from '@/components/brand/loading-mark';

/** A new build drops what older builds kept, since its screens may read it differently. */
const BUSTER = process.env.NEXT_PUBLIC_BUILD_VERSION ?? 'dev';

/** Tells the provider who is signed in, once /auth/me answers. */
function MemberWatcher({ onMember, children }: { onMember: (id: string) => void; children: ReactNode }) {
  const me = useMe();
  const id = me.data?.id;
  useEffect(() => {
    if (id) onMember(id);
  }, [id, onMember]);
  return <>{children}</>;
}

/**
 * The phone app's own query client, kept on the phone per member for offline reading (feature 011,
 * research R4). The last member's data opens at once (FR-017); when /auth/me names someone else, the
 * app switches to their data and deletes the previous member's. An expired session keeps the data
 * (drafts survive) and the API client sends the member to sign in.
 */
export function PhoneProviders({ children }: { children: ReactNode }) {
  const [memberId, setMemberId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setMemberId(lastMember());
    setReady(true);
  }, []);
  // One client per member, so nothing of one member is ever in another's cache.
  const client = useMemo(() => {
    void memberId;
    return makeQueryClient();
  }, [memberId]);
  const persister = useMemo(() => (memberId ? createIdbPersister(memberId) : null), [memberId]);

  const onMember = useCallback(
    (id: string) => {
      if (id === memberId) return;
      void (async () => {
        await deleteOtherMembersData(id);
        rememberMember(id);
        setMemberId(id);
      })();
    },
    [memberId],
  );

  if (!ready) {
    return (
      <div className="mx-auto flex h-dvh max-w-md items-center justify-center text-sm text-muted-foreground" data-testid="app-loading" data-waiting="providers">
        <LoadingMark label="Getting the app ready" />
      </div>
    );
  }
  const content = <MemberWatcher onMember={onMember}>{children}</MemberWatcher>;
  if (!persister) return <QueryClientProvider client={client}>{content}</QueryClientProvider>;
  return (
    <PersistQueryClientProvider
      client={client}
      persistOptions={{ persister, maxAge: APP_CACHE_MAX_AGE_MS, buster: BUSTER, dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery } }}
    >
      {content}
    </PersistQueryClientProvider>
  );
}
