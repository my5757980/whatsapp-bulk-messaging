'use client';

import { Command } from 'cmdk';
import { Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import type { NavGroup } from '@/lib/design/nav';
import { cn } from '@/lib/utils';

/**
 * Jump to any screen (feature 012, FR-003, research R6): Ctrl/⌘ K or the search button. Lists only the
 * screens the member may open, filtered as they type.
 */
export function CommandPalette({ groups, className }: { groups: NavGroup[]; className?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search screens"
        className={cn(
          'flex h-9 items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground shadow-soft transition-colors hover:bg-accent hover:text-foreground max-lg:min-h-11 max-sm:w-11 max-sm:justify-center max-sm:px-0',
          className,
        )}
      >
        <Search className="h-4 w-4 shrink-0" aria-hidden />
        <span className="hidden sm:inline">Search…</span>
        <kbd className="ml-6 hidden rounded border bg-muted px-1.5 py-0.5 font-sans text-[11px] lg:inline">Ctrl K</kbd>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-xl" aria-describedby={undefined}>
          <DialogTitle className="sr-only">Go to a screen</DialogTitle>
          <Command label="Go to a screen" className="flex max-h-[min(28rem,70dvh)] flex-col">
            <div className="flex items-center gap-2 border-b px-4">
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              <Command.Input placeholder="Search screens…" className="h-12 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm" />
            </div>
            <Command.List className="overflow-y-auto p-2">
              <Command.Empty className="p-6 text-center text-sm text-muted-foreground">No screen matches.</Command.Empty>
              {groups.map((group) => (
                <Command.Group key={group.id} heading={group.label} className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Command.Item
                        key={item.href}
                        value={`${group.label} ${item.label}`}
                        onSelect={() => go(item.href)}
                        className="flex cursor-default items-center gap-3 rounded-md px-2 py-2 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground max-lg:min-h-11"
                      >
                        <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
                        {item.label}
                      </Command.Item>
                    );
                  })}
                </Command.Group>
              ))}
            </Command.List>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
