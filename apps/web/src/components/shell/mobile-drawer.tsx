'use client';

import { LogOut, Menu, ShieldCheck, Smartphone, BellRing } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Logo } from '@/components/brand/logo';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { isActive, type NavGroup, type NavItem } from '@/lib/design/nav';
import { cn } from '@/lib/utils';
import { UnreadBadge } from './side-nav';

/**
 * The menu on phones (feature 012, research R6): every section in a drawer from the left, plus the account
 * links the top bar has no room for. Each link closes the drawer.
 */
export function MobileDrawer({
  appName,
  groups,
  settings,
  pathname,
  unread,
  canChat,
  member,
  onSignOut,
}: {
  appName: string;
  groups: NavGroup[];
  settings: NavItem | null;
  pathname: string;
  unread: number;
  canChat: boolean;
  member: string;
  onSignOut: () => void;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const all = settings ? [...groups, { id: 'settings', label: 'Settings', items: [settings] }] : groups;
  const linkClass = 'flex min-h-11 items-center gap-3 rounded-md px-3 text-sm transition-colors hover:bg-accent';
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" aria-label="Open menu" className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-accent md:hidden">
          <Menu className="h-5 w-5" />
        </button>
      </SheetTrigger>
      <SheetContent side="left" title="Menu" className="content-start">
        <Logo name={appName} className="px-1" />
        <nav aria-label="Sections" className="grid gap-3">
          {all.map((group) => (
            <div key={group.id}>
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{group.label}</p>
              <ul className="grid gap-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item, pathname);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={close}
                        aria-current={active ? 'page' : undefined}
                        className={cn(linkClass, active && 'bg-primary-soft font-medium text-primary-soft-foreground')}
                      >
                        <Icon className="h-[18px] w-[18px]" aria-hidden />
                        {item.label}
                        {item.href === '/inbox' && <UnreadBadge count={unread} />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="grid gap-0.5 border-t pt-3">
          <p className="px-3 pb-1 text-xs text-muted-foreground">{member}</p>
          {canChat && (
            <Link href="/account/notifications" onClick={close} className={linkClass}>
              <BellRing className="h-[18px] w-[18px]" aria-hidden />
              Alerts
            </Link>
          )}
          <Link href="/account/two-factor" onClick={close} className={linkClass}>
            <ShieldCheck className="h-[18px] w-[18px]" aria-hidden />
            Two-factor
          </Link>
          {/* Feature 011 (US1): phones get the phone app. */}
          <Link href="/m" onClick={close} className={cn(linkClass, 'font-medium text-primary')}>
            <Smartphone className="h-[18px] w-[18px]" aria-hidden />
            Open the phone view
          </Link>
          <button type="button" onClick={onSignOut} className={cn(linkClass, 'text-left')}>
            <LogOut className="h-[18px] w-[18px]" aria-hidden />
            Sign out
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
