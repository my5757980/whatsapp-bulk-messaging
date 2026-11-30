'use client';

import { useIsRestoring, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Permission } from '@wbm/shared';
import { BarChart3, MessageCircle, MoreHorizontal, Users, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api-client';
import { firstScreen } from '@/lib/app/install';
import { appPath, useAppNavigate, useScreen, type AppScreen, type AppTab } from '@/lib/app/navigate';
import { useOnline } from '@/lib/app/online';
import { useServiceWorker } from '@/lib/app/sw-client';
import { useInboxEvents } from '@/lib/inbox-events';
import { useMe, type Me } from '@/lib/session';
import { myTwoFactorKey, type MyTwoFactor } from '@/lib/two-factor';
import { cn } from '@/lib/utils';
import { ChatScreen } from './chats/chat-screen';
import { ChatsScreen } from './chats/chats-screen';
import { BroadcastWizard } from './broadcast/broadcast-wizard';
import { ResultsScreen } from './results/results-screen';
import { ContactScreen } from './contacts/contact-screen';
import { ContactsScreen } from './contacts/contacts-screen';
import { PhoneImportScreen } from './contacts/phone-import';
import { InstallBanner } from './install-help';
import { MoreScreen } from './more/more-screen';
import { OfflineBanner } from './offline-banner';
import { UpdatedNotice } from './updated-notice';
import { LoadingMark } from '@/components/brand/loading-mark';

const TABS: Array<{ tab: AppTab; label: string; icon: LucideIcon; permission?: Permission }> = [
  { tab: 'chats', label: 'Chats', icon: MessageCircle, permission: 'inbox.view' },
  { tab: 'contacts', label: 'Contacts', icon: Users, permission: 'contacts.view' },
  { tab: 'results', label: 'Results', icon: BarChart3, permission: 'campaigns.view' },
  { tab: 'more', label: 'More', icon: MoreHorizontal },
];

function Screen({ tab, screen, me }: { tab: AppTab; screen: AppScreen; me: Me }) {
  switch (tab) {
    case 'chats':
      return screen.id ? <ChatScreen id={screen.id} meId={me.id} /> : <ChatsScreen />;
    case 'contacts':
      if (screen.sub === 'import') return <PhoneImportScreen />;
      return screen.id ? <ContactScreen id={screen.id} /> : <ContactsScreen />;
    case 'results':
      return screen.sub === 'broadcast' ? <BroadcastWizard /> : <ResultsScreen />;
    case 'more':
      return <MoreScreen me={me} sub={screen.id} />;
  }
}

/**
 * The installed app's frame (feature 011, research R2): screens chosen from the path after mount, bottom
 * tabs by permission, the offline banner, the "Updated" notice and the 010 two-factor reminder.
 */
export function PhoneShell() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const me = useMe();
  const screen = useScreen();
  const navigate = useAppNavigate();
  const online = useOnline();
  const worker = useServiceWorker(mounted);
  const permissions = new Set<Permission>(me.data?.permissions ?? []);
  // One live event stream while the app is open and online (FR-008).
  useInboxEvents(mounted && online && permissions.has('inbox.view'));
  const twoFactor = useQuery({ queryKey: myTwoFactorKey, queryFn: () => api<MyTwoFactor>('/me/2fa'), enabled: Boolean(me.data), staleTime: 60_000, retry: false });
  const restoring = useIsRestoring();
  // Back online: refresh what the screens show (FR-019). React Query assumes a connection when the app
  // opens, so after opening offline it would not notice the connection coming back by itself.
  const queryClient = useQueryClient();
  const wasOnline = useRef(online);
  useEffect(() => {
    if (online && !wasOnline.current) void queryClient.invalidateQueries();
    wasOnline.current = online;
  }, [online, queryClient]);

  if (!mounted || !me.data) {
    // Offline with nothing kept on this phone (never opened online, or signed out): say so instead of waiting.
    const nothingKept = mounted && !online && !restoring && !me.isFetching;
    return (
      <div
        className="mx-auto flex h-dvh max-w-md flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground"
        data-testid="app-loading"
        data-waiting={!mounted ? 'start' : restoring ? 'phone-storage' : 'member'}
      >
        {nothingKept ? 'You are offline, and nothing is saved on this phone yet. Connect once to sign in and load your chats.' : <LoadingMark label="Opening your chats" />}
      </div>
    );
  }

  const tabs = TABS.filter((t) => !t.permission || permissions.has(t.permission));
  const tab: AppTab = screen.tab && tabs.some((t) => t.tab === screen.tab) ? screen.tab : firstScreen(permissions);
  // Inside a chat the composer needs the room; the tabs come back on the list.
  const showTabs = !(tab === 'chats' && screen.id) && screen.sub !== 'broadcast';
  const mustSetUp = twoFactor.data?.required === true && !twoFactor.data.enabled;

  return (
    <div className="mx-auto flex h-dvh w-full max-w-md flex-col bg-background pt-[env(safe-area-inset-top)]" data-testid="phone-app">
      {!online && <OfflineBanner />}
      {worker.updatedTo && <UpdatedNotice onClose={worker.dismiss} />}
      {mustSetUp && (
        <div role="status" className="border-b bg-warning/20 px-4 py-2 text-sm" data-testid="two-factor-banner">
          Your company requires two-factor sign-in.{' '}
          <a href="/account/two-factor" className="font-medium underline">
            Set it up now
          </a>
        </div>
      )}
      {showTabs && <InstallBanner />}
      <div className="min-h-0 flex-1">
        <Screen tab={tab} screen={screen} me={me.data} />
      </div>
      {showTabs && (
        <nav aria-label="App sections" className="grid shrink-0 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
          {tabs.map(({ tab: t, label, icon: Icon }) => (
            <button
              key={t}
              type="button"
              aria-current={t === tab ? 'page' : undefined}
              onClick={() => navigate(appPath(t))}
              className={cn('group flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs transition-colors', t === tab ? 'font-medium text-primary' : 'text-muted-foreground')}
            >
              <span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200', t === tab ? 'bg-primary-soft' : 'group-active:bg-accent')}>
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              {label}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
