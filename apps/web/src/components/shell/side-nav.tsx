'use client';

import Link from 'next/link';
import { LogoMark } from '@/components/brand/logo';
import { Tooltip } from '@/components/ui/tooltip';
import { isActive, type NavGroup, type NavItem } from '@/lib/design/nav';
import { cn } from '@/lib/utils';

/** The unread pill on Live chat; one accessible label whatever the menu width. */
export function UnreadBadge({ count, compact = false }: { count: number; compact?: boolean }) {
  if (count <= 0) return null;
  const text = count > 99 ? '99+' : String(count);
  return (
    <span
      aria-label={`${count} unread chats`}
      className={cn(
        'ml-auto rounded-full bg-coral px-2 py-0.5 text-xs font-semibold text-foreground tabular-nums',
        compact && 'md:absolute md:right-1.5 md:top-1 md:ml-0 md:px-1.5 md:text-[10px] lg:static lg:ml-auto lg:px-2 lg:text-xs',
      )}
    >
      {text}
    </span>
  );
}

function NavLink({ item, pathname, unread, onNavigate }: { item: NavItem; pathname: string; unread?: number; onNavigate?: () => void }) {
  const active = isActive(item, pathname);
  const Icon = item.icon;
  return (
    <li>
      <Tooltip content={item.label} side="right" className="lg:hidden">
        <Link
          href={item.href}
          onClick={onNavigate}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'relative flex items-center gap-3 rounded-md px-3 py-2 text-sm text-ink-muted transition-colors duration-150 hover:bg-ink-hover hover:text-ink-foreground max-lg:min-h-11 md:justify-center lg:justify-start',
            active &&
              'bg-ink-active font-medium text-ink-foreground before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-primary-bright',
          )}
        >
          <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
          <span className="truncate md:sr-only lg:not-sr-only">{item.label}</span>
          {unread !== undefined && <UnreadBadge count={unread} compact />}
        </Link>
      </Tooltip>
    </li>
  );
}

/**
 * The main menu (feature 012, research R6): an ink column with the groups. From 1024 px it is the full
 * menu; at 768–1023 px an icon rail whose labels show as tooltips (they stay in the accessible name);
 * below 768 px it is hidden and the top bar's drawer takes over.
 */
export function SideNav({
  appName,
  groups,
  settings,
  pathname,
  unread,
}: {
  appName: string;
  groups: NavGroup[];
  settings: NavItem | null;
  pathname: string;
  unread: number;
}) {
  return (
    <aside aria-label="Main menu" data-print="hide" className="sticky top-0 hidden h-dvh shrink-0 flex-col bg-ink text-ink-foreground md:flex md:w-[4.5rem] lg:w-64">
      <div className="flex h-16 items-center gap-2.5 px-4 md:justify-center lg:justify-start">
        <LogoMark />
        <span className="truncate font-display text-base font-semibold tracking-tight md:sr-only lg:not-sr-only">{appName}</span>
      </div>
      <nav aria-label="Sections" className="flex-1 overflow-y-auto px-2 pb-4 [scrollbar-width:thin] lg:px-3">
        {groups.map((group) => (
          <div key={group.id} className="mt-3 first:mt-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted md:sr-only lg:not-sr-only">{group.label}</p>
            <ul className="grid gap-0.5">
              {group.items.map((item) => (
                <NavLink key={item.href} item={item} pathname={pathname} unread={item.href === '/inbox' ? unread : undefined} />
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {settings && (
        <ul className="border-t border-ink-hover p-2 lg:p-3">
          <NavLink item={settings} pathname={pathname} />
        </ul>
      )}
    </aside>
  );
}

export { NavLink };
