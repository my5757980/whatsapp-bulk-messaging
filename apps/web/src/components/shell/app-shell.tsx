'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Permission } from '@wbm/shared';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { PageSkeleton } from '@/components/ui/skeleton';
import { PageTransition } from '@/components/motion/page-transition';
import { patternFor } from '@/lib/design/patterns';
import { api } from '@/lib/api-client';
import { signOutOnThisPhone } from '@/lib/app/sign-out';
import { SETTINGS_ITEM, visibleGroups } from '@/lib/design/nav';
import { useInboxEvents, useNewMessageSound } from '@/lib/inbox-events';
import { queryKeys } from '@/lib/query';
import { useMe } from '@/lib/session';
import { myTwoFactorKey, type MyTwoFactor } from '@/lib/two-factor';
import { CommandPalette } from './command-palette';
import { MobileDrawer } from './mobile-drawer';
import { SideNav } from './side-nav';
import { TopBar } from './top-bar';

/** Screens that fill the area under the top bar edge to edge, with their own scrolling panes (live chat). */
export const EDGE_TO_EDGE: readonly RegExp[] = [/^\/inbox$/];

/**
 * The authenticated frame (feature 012, research R5/R6; it keeps everything T070, 002, 010 and 011 put in
 * the old layout): the grouped side menu, the top bar, the live event stream and its badge and sound,
 * the two-factor reminder and sign-out. The page body owns no sideways scroll (FR-001).
 */
export function AppShell({ appName, children }: { appName: string; children: ReactNode }) {
  const me = useMe();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const canChat = me.data?.permissions.includes('inbox.view') ?? false;
  // One live event stream per tab, on every dashboard page (badges and sound work everywhere).
  useInboxEvents(canChat);
  useNewMessageSound(canChat);
  const unread = useQuery({
    queryKey: queryKeys.inboxUnread,
    queryFn: () => api<{ total: number }>('/inbox/unread'),
    enabled: canChat,
    refetchInterval: 60_000,
    retry: false,
  });

  // Feature 010 (US6): members who must set up two-factor sign-in see a reminder until they do.
  const twoFactor = useQuery({ queryKey: myTwoFactorKey, queryFn: () => api<MyTwoFactor>('/me/2fa'), enabled: Boolean(me.data), staleTime: 60_000, retry: false });
  const mustSetUp = twoFactor.data?.required === true && !twoFactor.data.enabled;

  // Feature 011 (FR-020): signing out also removes this browser's alerts and anything the phone app kept here.
  async function signOut() {
    await signOutOnThisPhone(queryClient, me.data?.id ?? null);
  }

  if (me.isLoading) return <PageSkeleton variant="shell" />;
  if (!me.data) return null; // 401 redirects to /login inside the API client

  const permissions = new Set<Permission>(me.data.permissions);
  const can = (permission: Permission) => permissions.has(permission);
  const groups = visibleGroups(can);
  const settings = can(SETTINGS_ITEM.permission) ? SETTINGS_ITEM : null;
  const unreadCount = unread.data?.total ?? 0;
  const paletteGroups = settings ? [...groups, { id: 'settings', label: 'Settings', items: [settings] }] : groups;
  const edge = EDGE_TO_EDGE.some((route) => route.test(pathname));
  // The screen's layout pattern on its root, from one list (T048).
  const pattern = patternFor(pathname);

  return (
    <>
      <div className="flex min-h-dvh bg-background">
        <SideNav appName={appName} groups={groups} settings={settings} pathname={pathname} unread={unreadCount} />
        <div className={edge ? 'flex h-dvh min-w-0 flex-1 flex-col' : 'flex min-w-0 flex-1 flex-col'}>
          <TopBar
            drawer={
              <MobileDrawer
                appName={appName}
                groups={groups}
                settings={settings}
                pathname={pathname}
                unread={unreadCount}
                canChat={canChat}
                name={me.data.name}
                role={me.data.role}
                onSignOut={signOut}
              />
            }
            search={<CommandPalette groups={paletteGroups} />}
            canChat={canChat}
            canAssist={can('assistant.use')}
            name={me.data.name}
            role={me.data.role}
            onSignOut={signOut}
          />
          {mustSetUp && !pathname.startsWith('/account/two-factor') ? (
            <div role="status" className="border-b bg-warning-soft px-4 py-2 text-sm text-warning-text lg:px-6" data-testid="two-factor-banner">
              Your company requires two-factor sign-in.{' '}
              <Link href="/account/two-factor" className="font-medium underline">
                Set it up now
              </Link>
            </div>
          ) : null}
          {edge ? (
            <main id="main" data-pattern={pattern} className="flex min-h-0 min-w-0 flex-1 flex-col">
              <PageTransition>{children}</PageTransition>
            </main>
          ) : (
            <main id="main" data-pattern={pattern} className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
              <div className="mx-auto w-full min-w-0 max-w-[100rem]">
                <PageTransition>{children}</PageTransition>
              </div>
            </main>
          )}
        </div>
      </div>
    </>
  );
}
