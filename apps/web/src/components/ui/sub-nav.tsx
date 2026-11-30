'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

export interface SubNavItem {
  href: string;
  label: string;
  /** Active only on this exact path (a section's own list page next to its sub-pages). */
  exact?: boolean;
}

/**
 * Sub-navigation (feature 012, contracts/design-guide.md §3): a list down the side from 1024 px when
 * `side`, else a row; below 1024 px a strip of chips that scrolls sideways inside itself. One DOM for all
 * widths, so links are never doubled.
 */
export function SubNav({ items, label, side = false, className }: { items: SubNavItem[]; label: string; side?: boolean; className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className={cn('min-w-0', className)}>
      <ul
        className={cn(
          'flex gap-1 overflow-x-auto pb-1 [contain:inline-size] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
          side && 'lg:flex-col lg:overflow-visible lg:pb-0',
        )}
      >
        {items.map((item) => {
          const active = pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`));
          return (
            <li key={item.href} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex items-center whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors duration-150 max-lg:min-h-11',
                  side && 'lg:rounded-md lg:px-3 lg:py-2',
                  active ? 'bg-primary-soft font-medium text-primary-soft-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
