'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { toast } from '@/components/ui/toaster';
import { api, ApiError } from '@/lib/api-client';
import type { ConversationDetail } from '@/lib/inbox-types';
import { initials } from '@/lib/initials';
import { Can } from '@/lib/permissions';
import { queryKeys } from '@/lib/query';
import { ContactPayments } from './contact-payments';
import { JourneyList } from './journey-list';

const CONSENT = { OPTED_IN: 'Opted in', OPTED_OUT: 'Opted out', UNKNOWN: 'Unknown' } as const;

const PANEL_CLASS = {
  // Feature 012 (T034): the live chat page's third pane.
  pane: 'min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 text-sm',
  panel: 'hidden min-h-0 overflow-y-auto border-l p-4 text-sm lg:block',
  // The phone app's sheet (011).
  sheet: 'min-h-0 text-sm',
} as const;

/**
 * Chat profile (T074, FR-033, FR-034): counters, source, first-message tag, recent campaigns,
 * attributes and tags (editable with contacts.manage), the journey, and block / unblock.
 */
export function ProfilePanel({ id, variant = 'panel' }: { id: string; variant?: keyof typeof PANEL_CLASS }) {
  const queryClient = useQueryClient();
  const detail = useQuery({ queryKey: queryKeys.inboxConversation(id), queryFn: () => api<ConversationDetail>(`/inbox/conversations/${id}`) });
  const tags = useQuery({ queryKey: ['tags'], queryFn: () => api<Array<{ id: string; name: string }>>('/tags') });
  const [attrKey, setAttrKey] = useState('');
  const [attrValue, setAttrValue] = useState('');
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.inboxConversation(id) });
    void queryClient.invalidateQueries({ queryKey: ['journey', id] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.inboxLists });
  };
  const edit = useMutation({
    mutationFn: (body: Record<string, unknown>) => api(`/inbox/conversations/${id}/contact`, { method: 'PATCH', json: body }),
    onSuccess: refresh,
    onError: (error) => toast.error(error instanceof ApiError ? (error.details?.[0] ? `${error.details[0].field} ${error.details[0].issue}` : error.message) : 'Could not save'),
  });
  const block = useMutation({
    mutationFn: (blocked: boolean) => api(`/contacts/${detail.data?.profile.contactId}/block`, { method: blocked ? 'POST' : 'DELETE' }),
    onSuccess: refresh,
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'Could not change blocking'),
  });

  const chat = detail.data;
  if (!chat) {
    return detail.isLoading ? (
      <div className={PANEL_CLASS[variant]} role="status" aria-busy="true">
        <span className="sr-only">Loading the contact</span>
        <div className="grid justify-items-center gap-2 pb-4">
          <Skeleton className="h-14 w-14 rounded-full" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="grid gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="grid gap-1.5">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3.5 w-full" />
            </div>
          ))}
        </div>
      </div>
    ) : null;
  }
  const p = chat.profile;
  const tagIds = new Set(p.tags.map((t) => t.id));

  return (
    <aside className={PANEL_CLASS[variant]} aria-label="Contact">
      <div className="mb-4 flex items-center gap-3">
        <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary-soft font-display text-base font-semibold text-primary-soft-foreground">
          {initials(p.name ?? p.phone ?? '?')}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-base font-semibold">{p.name ?? 'Contact'}</h3>
          <StatusBadge domain="consent" value={p.consentStatus} className="mt-1" />
        </div>
        {p.blocked && <Badge variant="destructive">Blocked</Badge>}
      </div>
      <dl className="grid gap-2">
        <Field label="Phone">{p.phone ?? '—'}</Field>
        <Field label="Last active">{chat.lastActiveAt ? new Date(chat.lastActiveAt).toLocaleString() : '—'}</Field>
        <Field label="Consent">{CONSENT[p.consentStatus]}</Field>
        <Field label="Source">{p.leadSource ?? '—'}</Field>
        <Field label="Messages">
          {chat.templateMessageCount} template · {chat.sessionMessageCount} replies · {chat.unresolvedRequests} open requests
        </Field>
        <Field label="First-message tag">
          <Can permission="contacts.manage" fallback={<span>{p.firstMessageTag?.name ?? '—'}</span>}>
            <NativeSelect aria-label="First-message tag" value={p.firstMessageTag?.id ?? ''} onChange={(e) => edit.mutate({ firstMessageTagId: e.target.value || null })}>
              <option value="">None</option>
              {tags.data?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </NativeSelect>
          </Can>
        </Field>
        <Field label="Tags">
          <span className="flex flex-wrap gap-1">
            {p.tags.map((t) => (
              <Badge key={t.id} variant="outline" className="gap-1">
                {t.name}
                <Can permission="contacts.manage">
                  <button type="button" aria-label={`Remove tag ${t.name}`} onClick={() => edit.mutate({ removeTagIds: [t.id] })}>
                    ×
                  </button>
                </Can>
              </Badge>
            ))}
            {p.tags.length === 0 && <span className="text-muted-foreground">None</span>}
          </span>
          <Can permission="contacts.manage">
            <NativeSelect aria-label="Add a tag" className="mt-1" value="" onChange={(e) => e.target.value && edit.mutate({ addTagIds: [e.target.value] })}>
              <option value="">Add a tag…</option>
              {tags.data
                ?.filter((t) => !tagIds.has(t.id))
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </NativeSelect>
          </Can>
        </Field>
        <Field label="Attributes">
          <ul className="grid gap-0.5">
            {Object.entries(p.attributes).map(([key, value]) => (
              <li key={key}>
                <span className="text-muted-foreground">{key}:</span> {String(value)}
              </li>
            ))}
            {Object.keys(p.attributes).length === 0 && <li className="text-muted-foreground">None</li>}
          </ul>
          <Can permission="contacts.manage">
            <form
              className="mt-1.5 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-1"
              onSubmit={(e) => {
                e.preventDefault();
                if (!attrKey.trim()) return;
                edit.mutate({ attributes: { [attrKey.trim()]: attrValue.trim() || null } });
                setAttrKey('');
                setAttrValue('');
              }}
            >
              <Input aria-label="Attribute key" placeholder="key" value={attrKey} onChange={(e) => setAttrKey(e.target.value)} />
              <Input aria-label="Attribute value" placeholder="value (empty removes)" value={attrValue} onChange={(e) => setAttrValue(e.target.value)} />
              <Button type="submit" size="sm" variant="secondary">
                Set
              </Button>
            </form>
          </Can>
        </Field>
        {chat.recentCampaigns.length > 0 && (
          <Field label="Recent campaigns">
            <ul className="grid gap-0.5">
              {chat.recentCampaigns.map((c) => (
                <li key={`${c.campaignId}-${c.sentAt}`}>
                  {c.name} <span className="text-xs text-muted-foreground">({c.status.toLowerCase()})</span>
                </li>
              ))}
            </ul>
          </Field>
        )}
      </dl>
      {p.contactId && (
        <Can permission="inbox.reply">
          <div className="mt-4">
            {p.blocked ? (
              <Button variant="outline" size="sm" onClick={() => block.mutate(false)} disabled={block.isPending}>
                Unblock contact
              </Button>
            ) : (
              <ConfirmDialog
                trigger={
                  <Button variant="ghost" size="sm" className="text-destructive">
                    Block contact
                  </Button>
                }
                title="Block this contact?"
                description="Their messages are still saved but raise no alerts or automatic replies, and the chat leaves the live lists. Consent does not change."
                confirmLabel="Block"
                confirmVariant="destructive"
                onConfirm={() => block.mutateAsync(true)}
              />
            )}
          </div>
        </Can>
      )}
      {p.contactId ? <ContactPayments contactId={p.contactId} /> : null}
      <JourneyList conversationId={id} />
    </aside>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 border-b border-border/60 pb-2 last:border-0">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}
