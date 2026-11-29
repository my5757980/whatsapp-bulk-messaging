'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Permission } from '@wbm/shared';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { AssistantButton } from '@/components/ai/assistant-panel';
import { NotificationsBell } from '@/components/layout/notifications-bell';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { signOutOnThisPhone } from '@/lib/app/sign-out';
import { useInboxEvents, useNewMessageSound } from '@/lib/inbox-events';
import { queryKeys } from '@/lib/query';
import { useMe } from '@/lib/session';
import { myTwoFactorKey, type MyTwoFactor } from '@/lib/two-factor';
import { cn } from '@/lib/utils';

const NAV: Array<{ href: string; label: string; permission: Permission }> = [
  { href: '/inbox', label: 'Live chat', permission: 'inbox.view' },
  { href: '/campaigns', label: 'Campaigns', permission: 'campaigns.view' },
  // Feature 009: overview, team member and opt-in reports.
  { href: '/reports', label: 'Reports', permission: 'reports.view' },
  { href: '/drips', label: 'Drips', permission: 'campaigns.view' },
  { href: '/automations', label: 'Automations', permission: 'campaigns.view' },
  { href: '/contacts', label: 'Contacts', permission: 'contacts.view' },
  { href: '/templates', label: 'Templates', permission: 'templates.view' },
  { href: '/flows', label: 'Flows', permission: 'flows.manage' },
  { href: '/ai-agents', label: 'AI agents', permission: 'ai.manage' },
  { href: '/ai-usage', label: 'AI usage', permission: 'ai.usage' },
  { href: '/api-messages', label: 'API messages', permission: 'campaigns.view' },
  { href: '/ads', label: 'Ads', permission: 'campaigns.view' },
  { href: '/payments', label: 'Payments', permission: 'payments.view' },
  { href: '/catalog', label: 'Catalog', permission: 'integrations.manage' },
  { href: '/forms', label: 'Forms', permission: 'forms.manage' },
  { href: '/integrations/stores', label: 'Integrations', permission: 'campaigns.view' },
  // Feature 009: the website chat button and the link generator.
  { href: '/website-button', label: 'Website button', permission: 'campaigns.view' },
  { href: '/tools/whatsapp-link', label: 'Link generator', permission: 'templates.view' },
  { href: '/settings/numbers', label: 'Settings', permission: 'settings.view' },
];

/** Authenticated shell with a permission-filtered sidebar (T070). */
export default function DashboardLayout({ children }: { children: ReactNode }) {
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

  if (me.isLoading) return <div className="p-8 text-muted-foreground">Loading…</div>;
  if (!me.data) return null; // 401 redirects to /login inside the API client

  const permissions = new Set(me.data.permissions);
  const items = NAV.filter((item) => permissions.has(item.permission));

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-56 shrink-0 border-r bg-card p-4 md:block">
        <div className="mb-6 px-2 text-lg font-semibold">WBM</div>
        <nav className="grid gap-1">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'rounded-md px-3 py-2 text-sm hover:bg-accent',
                pathname.startsWith(item.href.split('/').slice(0, 2).join('/')) && 'bg-accent font-medium',
              )}
            >
              <span className="flex items-center justify-between gap-2">
                {item.label}
                {item.href === '/inbox' && (unread.data?.total ?? 0) > 0 && (
                  <span
                    className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground"
                    aria-label={`${unread.data!.total} unread chats`}
                  >
                    {unread.data!.total > 99 ? '99+' : unread.data!.total}
                  </span>
                )}
              </span>
            </Link>
          ))}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-end gap-3 border-b px-6 py-3 text-sm">
          {/* Feature 011 (US1): phones get the phone app. */}
          <Link href="/m" className="mr-auto font-medium text-primary md:hidden">
            Open the phone view
          </Link>
          {canChat && (
            <Link href="/account/notifications" className="text-muted-foreground hover:text-foreground">
              Alerts
            </Link>
          )}
          {permissions.has('assistant.use') && <AssistantButton />}
          <NotificationsBell />
          <Link href="/account/two-factor" className="text-muted-foreground hover:text-foreground">
            Two-factor
          </Link>
          <span className="text-muted-foreground">
            {me.data.name} · {me.data.role.toLowerCase()}
          </span>
          <Button variant="ghost" size="sm" onClick={signOut}>
            Sign out
          </Button>
        </header>
        {mustSetUp && !pathname.startsWith('/account/two-factor') ? (
          <div role="status" className="border-b bg-warning/20 px-6 py-2 text-sm" data-testid="two-factor-banner">
            Your company requires two-factor sign-in.{' '}
            <Link href="/account/two-factor" className="font-medium underline">
              Set it up now
            </Link>
          </div>
        ) : null}
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
