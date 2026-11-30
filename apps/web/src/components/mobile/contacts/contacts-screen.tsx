'use client';

import { useQuery } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { RowsSkeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { STAGGER_CLASS, staggerStyle } from '@/lib/design/motion';
import { api } from '@/lib/api-client';
import { appPath, useAppNavigate } from '@/lib/app/navigate';
import { usePermissions } from '@/lib/permissions';
import type { Contact } from '@/lib/types';
import { ScreenHeader } from '../screen-header';

/** Contacts on the phone (US7, T059): search by name or phone; phones arrive masked for masked roles. */
export function ContactsScreen() {
  const navigate = useAppNavigate();
  const { can } = usePermissions();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);
  const contacts = useQuery({
    queryKey: ['contacts', { q, pageSize: 30 }],
    queryFn: () => api<{ items: Contact[] }>(`/contacts?pageSize=30${q ? `&q=${encodeURIComponent(q)}` : ''}`),
  });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ScreenHeader
        title="Contacts"
        actions={
          can('contacts.manage') ? (
            <button type="button" aria-label="Import from phone" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-accent" onClick={() => navigate('/m/contacts/import')}>
              <UserPlus className="h-5 w-5" />
            </button>
          ) : null
        }
      />
      <div className="shrink-0 border-b p-3">
        <Input className="min-h-11" placeholder="Search name or phone" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search contacts" />
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto" data-testid="contact-list">
        {contacts.isLoading && (
          <li>
            <RowsSkeleton rows={6} label="Loading contacts" />
          </li>
        )}
        {!contacts.isLoading && (contacts.data?.items.length ?? 0) === 0 && (
          <li>
            {q ? (
              <EmptyState
                variant="nothing-found"
                title="No contacts found."
                description="Try another name or number."
                onClearFilters={() => {
                  setSearch('');
                  setQ('');
                }}
                className="py-8"
              />
            ) : (
              <EmptyState art="contacts" title="No contacts yet." description="Add people from your phone, or they arrive as customers write to you." className="py-8" />
            )}
          </li>
        )}
        {contacts.data?.items.map((c, index) => (
          <li key={c.id} className={STAGGER_CLASS} style={staggerStyle(index)}>
            <button type="button" onClick={() => navigate(appPath('contacts', c.id))} className="grid min-h-16 w-full gap-0.5 border-b px-4 py-2 text-left active:bg-accent" data-testid="contact-row">
              <span className="truncate font-medium">{c.name ?? c.phone}</span>
              <span className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
                <span>{c.phone}</span>
                {c.tags.slice(0, 3).map((t) => (
                  <Badge key={t} variant="secondary">
                    {t}
                  </Badge>
                ))}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
