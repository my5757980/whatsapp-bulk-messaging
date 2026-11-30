'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { AssistantButton } from '@/components/ai/assistant-panel';
import { LogoMark } from '@/components/brand/logo';
import { NotificationsBell } from '@/components/layout/notifications-bell';
import { Button } from '@/components/ui/button';

/**
 * The bar above every dashboard page (feature 012, research R6). Phones get the menu button and the logo;
 * links that do not fit move into the drawer. The labels stay as before ("Alerts", "Two-factor",
 * "Sign out"), since members and tests know them.
 */
export function TopBar({
  drawer,
  search,
  canChat,
  canAssist,
  member,
  onSignOut,
}: {
  drawer: ReactNode;
  search: ReactNode;
  canChat: boolean;
  canAssist: boolean;
  member: string;
  onSignOut: () => void;
}) {
  return (
    <header data-print="hide" className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-card/90 px-2 backdrop-blur sm:px-4 lg:h-16 lg:gap-3 lg:px-6">
      {drawer}
      <Link href="/" className="flex min-h-11 min-w-11 items-center justify-center md:hidden" aria-label="Home">
        <LogoMark />
      </Link>
      {search}
      <div className="ml-auto flex min-w-0 items-center gap-1.5 text-sm sm:gap-2 lg:gap-3">
        {canChat && (
          <Link href="/account/notifications" className="hidden min-h-11 min-w-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground md:inline-flex lg:min-h-0 lg:min-w-0">
            Alerts
          </Link>
        )}
        {canAssist && <AssistantButton />}
        <NotificationsBell />
        <Link href="/account/two-factor" className="hidden items-center text-muted-foreground transition-colors hover:text-foreground lg:inline-flex">
          Two-factor
        </Link>
        <span className="hidden truncate text-muted-foreground xl:inline">{member}</span>
        <Button variant="ghost" size="sm" className="hidden md:inline-flex" onClick={onSignOut}>
          Sign out
        </Button>
      </div>
    </header>
  );
}
