'use client';

import { Command } from 'cmdk';
import { Search } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import type { NavGroup } from '@/lib/design/nav';

/**
 * The screen search itself (feature 012, FR-003, research R6). It loads the first time it opens, so the
 * search library is not part of any page's first load (FR-034).
 */
export function CommandPaletteDialog({
  open,
  onOpenChange,
  groups,
  onGo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: NavGroup[];
  onGo: (href: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
              <Command.Group
                key={group.id}
                heading={group.label}
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Command.Item
                      key={item.href}
                      value={`${group.label} ${item.label}`}
                      onSelect={() => onGo(item.href)}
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
  );
}
