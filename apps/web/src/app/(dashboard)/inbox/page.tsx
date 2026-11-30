'use client';

import { ArrowLeft } from 'lucide-react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useRef } from 'react';
import { ConversationList } from '@/components/inbox/conversation-list';
import { RequirePermission } from '@/components/require-permission';
import { Button } from '@/components/ui/button';
import { Panes, type PaneDef } from '@/components/ui/panes';
import { PageSkeleton, Skeleton } from '@/components/ui/skeleton';
import { ONE_PANE_BELOW_PX } from '@/lib/design/panes';
import { useMe } from '@/lib/session';

// The picture beside "Pick a chat", the chat itself (composer and its dialogs) and the contact load after
// the chat list, from their own chunks (FR-034): a phone opens on the list, and the chat follows a tap.
const EmptyIllustration = dynamic(() => import('@/components/illustrations').then((m) => m.EmptyIllustration), { ssr: false });

function PaneLoading({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" className="grid content-start gap-3 p-4">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Skeleton className="h-16 w-3/4 rounded-2xl" />
    </div>
  );
}
const ChatView = dynamic(() => import('@/components/inbox/chat-view').then((m) => m.ChatView), { ssr: false, loading: () => <PaneLoading label="Loading the chat" /> });
const ProfilePanel = dynamic(() => import('@/components/inbox/profile-panel').then((m) => m.ProfilePanel), { ssr: false, loading: () => <PaneLoading label="Loading the contact" /> });

type InboxPane = 'list' | 'chat' | 'profile';
const PANES: readonly InboxPane[] = ['list', 'chat', 'profile'];

/** One pane at a time (a phone): moving to a pane adds a history entry, so the phone's back button walks back. */
function onePane(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(`(max-width: ${ONE_PANE_BELOW_PX - 0.02}px)`).matches;
}

/**
 * Live chat (002 US1; feature 012, T034, FR-005): the chat list, the chat and the contact, as panes.
 * - phones: one pane at a time, chosen by `?pane=`, with back buttons and the phone's back button;
 * - tablets: the list and the chat; opening the contact shows it next to the chat in place of the list;
 * - from a 960 px area (a 1280 px laptop): all three.
 * `?c=` is the chosen chat, as before, so links from alerts keep working.
 */
function Inbox() {
  const me = useMe();
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  // Whether this page added the current history entry, so "Back" can undo it instead of adding another.
  const pushed = useRef(false);
  const selected = params.get('c');
  const requested = params.get('pane') as InboxPane | null;
  const active: InboxPane = selected && requested && PANES.includes(requested) ? requested : selected ? 'chat' : 'list';

  const go = (pane: InboxPane, chatId: string | null = selected) => {
    const href = chatId ? `${pathname}?c=${chatId}&pane=${pane}` : pathname;
    if (onePane() || pane === 'profile') {
      pushed.current = true;
      router.push(href, { scroll: false });
    } else {
      router.replace(href, { scroll: false });
    }
  };
  const back = (to: InboxPane) => {
    if (pushed.current) {
      pushed.current = false;
      router.back();
    } else {
      router.replace(selected ? `${pathname}?c=${selected}&pane=${to}` : pathname, { scroll: false });
    }
  };

  if (!me.data) return <PageSkeleton variant="panes" />;
  const canMonitor = me.data.permissions.includes('inbox.monitor');
  const profileOpen = active === 'profile';

  const panes: PaneDef[] = [
    {
      id: 'list',
      label: 'Chats',
      // On a tablet, an open contact takes the list's place next to the chat.
      className: `flex-1 bg-card @2xl:w-80 @2xl:flex-none @2xl:border-r @[80rem]:w-96 ${profileOpen ? '@2xl:@max-[60rem]:hidden' : ''}`,
      content: <ConversationList selectedId={selected} onSelect={(id) => go('chat', id)} />,
    },
    {
      id: 'chat',
      label: 'Conversation',
      className: 'flex-1 bg-background',
      content: selected ? (
        <ChatView
          key={selected}
          id={selected}
          meId={me.data.id}
          canMonitor={canMonitor}
          onBack={() => back('list')}
          onShowContact={() => go('profile')}
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <div className="w-40">
            <EmptyIllustration decorative />
          </div>
          <p className="font-display text-lg font-semibold">Pick a chat</p>
          <p className="max-w-xs text-sm text-muted-foreground">Choose a chat to start. New messages show up in the list as they arrive.</p>
        </div>
      ),
    },
  ];
  if (selected) {
    panes.push({
      id: 'profile',
      label: 'Contact details',
      from: profileOpen ? 'tablet' : 'laptop',
      className: 'flex-1 bg-card @2xl:w-80 @2xl:flex-none @2xl:border-l @[60rem]:w-72 @[80rem]:w-80',
      content: (
        <>
          <div className="flex items-center gap-2 border-b px-2 py-2 @[60rem]:hidden">
            <Button variant="ghost" size="sm" onClick={() => back('chat')}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back to chat
            </Button>
          </div>
          <ProfilePanel id={selected} variant="pane" />
        </>
      ),
    });
  }

  return <Panes panes={panes} active={active} className="h-full" />;
}

/** Live chat (US1): Open, Waiting for agent, Taken and Past chats, with live updates. */
export default function InboxPage() {
  return (
    <RequirePermission permission="inbox.view">
      <Suspense fallback={<PageSkeleton variant="panes" />}>
        <div data-pattern="P" className="flex min-h-0 flex-1 flex-col">
          <Inbox />
        </div>
      </Suspense>
    </RequirePermission>
  );
}
