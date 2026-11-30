'use client';

import { BellRing, LogOut, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { initials } from '@/lib/initials';

const ROLE_WORDS: Record<string, string> = { ADMIN: 'Admin', MANAGER: 'Manager', AGENT: 'Agent' };

/**
 * The member's own menu in the top bar (feature 013, FR-005): who is signed in, their alert settings,
 * two-factor sign-in and signing out, in one place instead of loose links. Keyboard: Enter or Space opens
 * it, the arrows move, Escape closes it and returns focus to the button.
 */
export function AccountMenu({ name, role, canChat, onSignOut }: { name: string; role: string; canChat: boolean; onSignOut: () => void }) {
  const roleWord = ROLE_WORDS[role] ?? role.toLowerCase();
  return (
    <DropdownMenu>
      {/* The name people see is the start of the button's name (WCAG 2.5.3, axe label-content-name-mismatch). */}
      <DropdownMenuTrigger
        className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full p-1 text-sm transition-colors duration-(--dur-fast) hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent lg:min-h-0 lg:min-w-0 xl:pr-3"
      >
        <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary-soft font-display text-xs font-semibold text-primary-soft-foreground">
          {initials(name)}
        </span>
        <span className="sr-only xl:not-sr-only xl:max-w-40 xl:truncate xl:font-medium">{name}</span>
        <span className="sr-only">, {roleWord}, account menu</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="grid gap-0.5 px-2.5 py-2 font-normal">
          <span className="truncate text-sm font-semibold text-foreground">{name}</span>
          <span className="text-xs text-muted-foreground">{roleWord}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {canChat ? (
          <DropdownMenuItem asChild>
            <Link href="/account/notifications">
              <BellRing aria-hidden />
              Alerts
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild>
          <Link href="/account/two-factor">
            <ShieldCheck aria-hidden />
            Two-factor
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onSignOut}>
          <LogOut aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
