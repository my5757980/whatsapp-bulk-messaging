'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { AssistantButton } from '@/components/ai/assistant-panel';
import { LogoMark } from '@/components/brand/logo';
import { NotificationsBell } from '@/components/layout/notifications-bell';
import { AccountMenu } from './account-menu';

/**
 * The bar above every dashboard page (feature 012, research R6; feature 013, FR-005): search on the left;
 * on the right the assistant, the alerts bell and one account menu (alerts settings, two-factor, sign
 * out) instead of loose links. Phones get the menu button and the logo as well.
 */
export function TopBar({
  drawer,
  search,
  canChat,
  canAssist,
  name,
  role,
  onSignOut,
}: {
  drawer: ReactNode;
  search: ReactNode;
  canChat: boolean;
  canAssist: boolean;
  name: string;
  role: string;
  onSignOut: () => void;
}) {
  return (
    <header data-print="hide" className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-card/85 px-2 backdrop-blur-md backdrop-saturate-150 sm:px-4 lg:h-16 lg:gap-3 lg:px-6">
      {drawer}
      <Link href="/" className="flex min-h-11 min-w-11 items-center justify-center md:hidden" aria-label="Home">
        <LogoMark />
      </Link>
      {search}
      <div className="ml-auto flex min-w-0 items-center gap-1 text-sm sm:gap-1.5 lg:gap-2">
        {canAssist && <AssistantButton />}
        <NotificationsBell />
        <span aria-hidden className="mx-1 hidden h-6 w-px bg-border lg:block" />
        <AccountMenu name={name} role={role} canChat={canChat} onSignOut={onSignOut} />
      </div>
    </header>
  );
}
