'use client';

import Link from 'next/link';
import { LogoMark } from '@/components/brand/logo';
import { isActive, type NavGroup, type NavItem } from '@/lib/design/nav';
import { cn } from '@/lib/utils';
import { RailTip } from './rail-tip';

/** The unread pill on Live chat, in marigold: customers are waiting on a person (DESIGN.md "Colour"). */
export function UnreadBadge({ count, compact = false }: { count: number; compact?: boolean }) {
  if (count <= 0) return null;
  const text = count > 99 ? '99+' : String(count);
  return (
    <span
      aria-label={`${text} unread chats`}
      className={cn(
        'ml-auto min-w-6 rounded-full bg-marigold px-2 py-0.5 text-center text-xs font-semibold text-marigold-foreground tabular-nums',
        compact && 'md:absolute md:right-1.5 md:top-1 md:ml-0 md:min-w-0 md:px-1.5 md:text-[10px] lg:static lg:ml-auto lg:min-w-6 lg:px-2 lg:text-xs',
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
      <RailTip label={item.label}>
        <Link
          href={item.href}
          onClick={onNavigate}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'group/nav relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors duration-(--dur-fast) hover:bg-ink-hover hover:text-ink-foreground max-lg:min-h-11 md:justify-center lg:justify-start',
            active &&
              'bg-ink-active font-medium text-ink-foreground before:absolute before:inset-y-1.5 before:-left-2 before:w-[3px] before:rounded-r-full before:bg-primary-bright lg:before:-left-3',
          )}
        >
          <Icon
            className={cn(
              'h-[18px] w-[18px] shrink-0 transition-[color,translate] duration-(--dur-fast) group-hover/nav:translate-x-px',
              active ? 'text-primary-bright' : 'text-ink-muted group-hover/nav:text-ink-foreground',
            )}
            aria-hidden
          />
          <span className="truncate md:sr-only lg:not-sr-only">{item.label}</span>
          {unread !== undefined && <UnreadBadge count={unread} compact />}
        </Link>
      </RailTip>
    </li>
  );
}

/**
 * The main menu (feature 012, research R6; feature 013 DESIGN.md "Layout"): the harbor-ink frame with
 * the groups in sentence case, a bright marker on the active section and a quiet dark scroll bar. From
 * 1024 px it is the full menu; at 768–1023 px an icon rail whose labels show as tooltips (they stay in the
 * accessible name); below 768 px it is hidden and the top bar's drawer takes over.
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
      <div className="flex h-16 items-center gap-2.5 px-4 md:justify-center lg:justify-start lg:px-5">
        <LogoMark />
        <span className="truncate font-display text-base font-semibold tracking-tight md:sr-only lg:not-sr-only">{appName}</span>
      </div>
      <nav aria-label="Sections" className="scroll-ink flex-1 overflow-y-auto px-2 pb-4 lg:px-3">
        {groups.map((group) => (
          <div key={group.id} className="mt-4 first:mt-1">
            <p className="px-3 pb-1.5 text-xs font-medium text-ink-muted md:sr-only lg:not-sr-only">{group.label}</p>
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
