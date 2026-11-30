'use client';

import { useQuery } from '@tanstack/react-query';
import { LEAD_SOURCE_LABELS, type LeadSourceKind } from '@wbm/shared';
import { Phone } from 'lucide-react';
import { MessageOnWhatsApp } from '@/components/inbox/message-on-whatsapp';
import { Badge } from '@/components/ui/badge';
import { RowsSkeleton } from '@/components/ui/skeleton';
import { api, ApiError } from '@/lib/api-client';
import { appPath, useAppNavigate } from '@/lib/app/navigate';
import { OFFLINE_REASON, useOnline } from '@/lib/app/online';
import { chatTime } from '@/lib/inbox-queries';
import type { ConversationList } from '@/lib/inbox-types';
import { STATE_LABEL } from '@/lib/inbox-types';
import { usePermissions } from '@/lib/permissions';
import type { ContactDetail } from '@/lib/types';
import { ScreenHeader } from '../screen-header';

const CONSENT: Record<string, string> = { OPTED_IN: 'Opted in', OPTED_OUT: 'Opted out', UNKNOWN: 'Unknown' };

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 border-b py-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

/**
 * A contact on the phone (US7, T059): tags, attributes, consent, lead source and recent chats, with
 * Call (only for roles that see full numbers, FR-028) and Chat (the chat, or the template step when
 * the reply window is closed).
 */
export function ContactScreen({ id }: { id: string }) {
  const navigate = useAppNavigate();
  const online = useOnline();
  const { can } = usePermissions();
  const contact = useQuery({ queryKey: ['contact', id], queryFn: () => api<ContactDetail>(`/contacts/${id}`) });
  const chats = useQuery({
    queryKey: ['inbox', 'conversations', { contactId: id }],
    queryFn: async () => {
      const [live, past] = await Promise.all(
        ['live', 'history'].map((view) => api<ConversationList>(`/inbox/conversations?view=${view}&contactId=${id}&limit=5`)),
      );
      return [...(live?.items ?? []), ...(past?.items ?? [])];
    },
    enabled: can('inbox.view'),
  });

  if (contact.isLoading) return <RowsSkeleton rows={5} label="Loading the contact" />;
  const missing = contact.error instanceof ApiError && contact.error.status === 404;
  if (!contact.data || missing) {
    return (
      <div className="flex h-full flex-col">
        <ScreenHeader title="Contact" back="/m/contacts" />
        <p className="p-4 text-sm text-muted-foreground">This contact is not available.</p>
      </div>
    );
  }
  const c = contact.data;
  const source = (c.leadSource as LeadSourceKind | undefined) ? LEAD_SOURCE_LABELS[c.leadSource as LeadSourceKind] : null;
  const attributes = Object.entries(c.attributes);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ScreenHeader title={c.name ?? c.phone} subtitle={c.phone} back="/m/contacts" />
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="mb-4 flex gap-2 [&_button]:min-h-11">
          {can('phones.full') && (
            <a href={`tel:${c.phone}`} className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border text-sm font-medium" data-testid="call-contact">
              <Phone className="h-4 w-4" aria-hidden /> Call
            </a>
          )}
          {can('inbox.view') && (
            <div className="flex flex-1 [&_button]:w-full" title={online ? undefined : OFFLINE_REASON}>
              <MessageOnWhatsApp contactId={c.id} label="Chat" onOpened={(chatId) => navigate(appPath('chats', chatId))} />
            </div>
          )}
        </div>
        <dl>
          <Row label="Tags">
            {c.tags.length ? (
              <span className="flex flex-wrap gap-1">
                {c.tags.map((t) => (
                  <Badge key={t} variant="secondary">
                    {t}
                  </Badge>
                ))}
              </span>
            ) : (
              '—'
            )}
          </Row>
          <Row label="Consent">{CONSENT[c.consentStatus] ?? c.consentStatus}</Row>
          <Row label="Lead source">{[source, c.leadSourceLabel].filter(Boolean).join(' · ') || '—'}</Row>
          {attributes.map(([key, value]) => (
            <Row key={key} label={key}>
              {String(value)}
            </Row>
          ))}
        </dl>
        {can('inbox.view') && (
          <section className="mt-4 grid gap-2" aria-label="Recent chats">
            <h2 className="font-medium">Recent chats</h2>
            {chats.data?.length === 0 && <p className="text-sm text-muted-foreground">No chats yet.</p>}
            {chats.data?.map((chat) => (
              <button key={chat.id} type="button" className="grid min-h-14 gap-0.5 rounded-md border px-3 py-2 text-left" onClick={() => navigate(appPath('chats', chat.id))}>
                <span className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate">{chat.lastMessagePreview ?? ' '}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{chatTime(chat.lastActivityAt)}</span>
                </span>
                <span className="text-xs text-muted-foreground">{STATE_LABEL[chat.state]}</span>
              </button>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
