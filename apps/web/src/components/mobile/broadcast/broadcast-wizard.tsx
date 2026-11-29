'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { toast } from '@/components/ui/toaster';
import { api, ApiError } from '@/lib/api-client';
import { OFFLINE_REASON, useOnline } from '@/lib/app/online';
import { useGlobalAttributes } from '@/lib/global-attributes';
import { queryKeys } from '@/lib/query';
import type { AttributeDefinition, Campaign, Estimate, Tag, Template, VariableSourceKind, WhatsAppNumber } from '@/lib/types';
import { ScreenHeader } from '../screen-header';

// Feature 011 (US6, research R7, FR-024 – FR-026): a broadcast from an approved template on the
// phone, through the 001 campaign routes, so the launch checks, estimate, limits and audit are the
// web's. Anything the phone steps do not offer is saved as a draft to finish on a computer.

type Audience = 'SEGMENT' | 'TAG' | 'ALL_OPTED_IN' | 'OTHER';
interface Mapping {
  source: Extract<VariableSourceKind, 'field' | 'attribute' | 'global' | 'static'>;
  key: string;
  value: string;
  fallback: string;
}
type Step = 'basics' | 'audience' | 'variables' | 'review' | 'done';

const SOURCES: Array<{ value: Mapping['source']; label: string }> = [
  { value: 'field', label: 'Contact field' },
  { value: 'attribute', label: 'Contact attribute' },
  { value: 'global', label: 'Global attribute' },
  { value: 'static', label: 'Same text for everyone' },
];

/** What the phone steps cannot fill: media headers, carousel cards, offers (and authentication templates). */
export function needsComputer(template: Template | undefined): string | null {
  if (!template) return null;
  if (template.kind === 'CAROUSEL') return 'Carousel cards are chosen on a computer.';
  if (template.kind === 'LIMITED_TIME_OFFER') return 'Offer codes and end times are set on a computer.';
  if (template.kind === 'AUTHENTICATION') return 'Authentication templates send one-time codes, not broadcasts.';
  const header = template.components.find((c) => c.type.toUpperCase() === 'HEADER');
  if (header?.format && header.format.toUpperCase() !== 'TEXT') return 'Templates with an image, video or document header are finished on a computer.';
  return null;
}

function mappingComplete(m: Mapping | undefined): boolean {
  if (!m) return false;
  return m.source === 'static' ? Boolean(m.value.trim()) : Boolean(m.key.trim());
}

export function BroadcastWizard() {
  const online = useOnline();
  const [step, setStep] = useState<Step>('basics');
  const [name, setName] = useState(() => `Phone broadcast ${new Date().toLocaleDateString()}`);
  const [numberId, setNumberId] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [audience, setAudience] = useState<Audience>('SEGMENT');
  const [segmentId, setSegmentId] = useState('');
  const [tagName, setTagName] = useState('');
  const [mapping, setMapping] = useState<Record<string, Mapping>>({});
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [scheduleAt, setScheduleAt] = useState('');
  const [result, setResult] = useState<{ draft: boolean; campaign: Campaign; reason?: string } | null>(null);

  const numbers = useQuery({ queryKey: queryKeys.numbers, queryFn: () => api<WhatsAppNumber[]>('/numbers') });
  const templates = useQuery({
    queryKey: ['templates', { status: 'APPROVED', numberId }],
    queryFn: () => api<Template[]>(`/templates?status=APPROVED&numberId=${numberId}`),
    enabled: Boolean(numberId),
  });
  const segments = useQuery({ queryKey: ['segments'], queryFn: () => api<{ items: Array<{ id: string; name: string }> }>('/segments') });
  const tags = useQuery({ queryKey: queryKeys.tags, queryFn: () => api<Tag[]>('/tags') });
  const attributes = useQuery({ queryKey: queryKeys.attributes, queryFn: () => api<AttributeDefinition[]>('/attributes') });
  const globals = useGlobalAttributes();
  const template = templates.data?.find((t) => t.id === templateId);
  const blocker = needsComputer(template);
  const connected = (numbers.data ?? []).filter((n) => n.connectionStatus === 'CONNECTED');

  const body = () => ({
    name,
    numberId: numberId || null,
    templateId: templateId || null,
    audienceType: audience === 'TAG' ? 'FILTER' : audience === 'SEGMENT' ? 'SEGMENT' : audience === 'ALL_OPTED_IN' ? 'ALL_OPTED_IN' : 'UPLOAD',
    segmentId: audience === 'SEGMENT' && segmentId ? segmentId : null,
    audienceFilter: audience === 'TAG' && tagName ? { all: [{ tag: tagName }] } : null,
    variableMapping: Object.fromEntries(
      Object.entries(mapping)
        .filter(([, m]) => mappingComplete(m))
        .map(([key, m]) => [key, m.source === 'static' ? { source: 'static', value: m.value } : { source: m.source, key: m.key, ...(m.fallback.trim() ? { fallback: m.fallback.trim() } : {}) }]),
    ),
  });

  /** The draft on the server: created once from the phone, then kept up to date. */
  const saveDraft = async (): Promise<Campaign> => {
    if (!campaign) {
      const created = await api<Campaign>('/campaigns', { method: 'POST', json: { ...body(), startedInApp: true } });
      setCampaign(created);
      return created;
    }
    const updated = await api<Campaign>(`/campaigns/${campaign.id}`, { method: 'PATCH', json: body() });
    setCampaign(updated);
    return updated;
  };

  const finishOnComputer = useMutation({
    mutationFn: async (reason: string) => ({ campaign: await saveDraft(), reason }),
    onSuccess: ({ campaign: saved, reason }) => {
      setResult({ draft: true, campaign: saved, reason });
      setStep('done');
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'The draft could not be saved'),
  });
  const review = useMutation({
    mutationFn: async () => {
      const saved = await saveDraft();
      return api<Estimate>(`/campaigns/${saved.id}/estimate`, { method: 'POST' });
    },
    onSuccess: (answer) => {
      setEstimate(answer);
      setStep('review');
    },
    onError: (error) => toast.error(error instanceof ApiError ? (error.details?.[0] ? `${error.details[0].field} ${error.details[0].issue}` : error.message) : 'The estimate could not be made'),
  });
  const launch = useMutation({
    mutationFn: async () => {
      if (!campaign) throw new Error('Save the broadcast first');
      const when = scheduleAt ? { scheduledAt: new Date(scheduleAt).toISOString(), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone } : {};
      await api(`/campaigns/${campaign.id}/launch`, { method: 'POST', json: when });
      return campaign;
    },
    onSuccess: (saved) => {
      setResult({ draft: false, campaign: saved });
      setStep('done');
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'The broadcast could not be sent'),
  });
  const busy = finishOnComputer.isPending || review.isPending || launch.isPending;

  const setMap = (key: string, patch: Partial<Mapping>) =>
    setMapping((current) => ({ ...current, [key]: { source: 'field', key: '', value: '', fallback: '', ...current[key], ...patch } }));

  const footer = (back: Step | null, next: () => void, nextLabel: string, nextDisabled: boolean) => (
    <div className="flex gap-2 border-t p-3">
      {back && (
        <Button variant="outline" className="min-h-11 flex-1" onClick={() => setStep(back)} disabled={busy}>
          Back
        </Button>
      )}
      <Button className="min-h-11 flex-1" onClick={next} disabled={nextDisabled || busy || !online} title={online ? undefined : OFFLINE_REASON}>
        {nextLabel}
      </Button>
    </div>
  );

  return (
    <div className="flex h-full flex-col">
      <ScreenHeader title="New broadcast" back="/m/results" subtitle={step === 'done' ? undefined : `Step ${['basics', 'audience', 'variables', 'review'].indexOf(step) + 1} of 4`} />
      {!online && <p className="border-b px-4 py-2 text-xs text-muted-foreground">{OFFLINE_REASON}</p>}

      {step === 'basics' && (
        <>
          <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4">
            <div className="grid gap-1">
              <Label htmlFor="broadcast-name">Broadcast name</Label>
              <Input id="broadcast-name" className="min-h-11" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="broadcast-number">Send from</Label>
              <NativeSelect id="broadcast-number" className="min-h-11" value={numberId} onChange={(e) => { setNumberId(e.target.value); setTemplateId(''); setMapping({}); }}>
                <option value="">Choose a number</option>
                {connected.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label} ({n.displayPhoneNumber})
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="broadcast-template">Approved template</Label>
              <NativeSelect id="broadcast-template" className="min-h-11" value={templateId} disabled={!numberId} onChange={(e) => { setTemplateId(e.target.value); setMapping({}); }}>
                <option value="">{numberId ? 'Choose a template' : 'Choose a number first'}</option>
                {templates.data?.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} · {t.language}
                  </option>
                ))}
              </NativeSelect>
            </div>
            {blocker && (
              <div className="grid gap-2 rounded-md border bg-muted/40 p-3 text-sm" data-testid="finish-on-computer">
                <p>{blocker}</p>
                <Button variant="outline" className="min-h-11" disabled={busy || !online} onClick={() => finishOnComputer.mutate(blocker)}>
                  Save as a draft for a computer
                </Button>
              </div>
            )}
          </div>
          {footer(null, () => setStep('audience'), 'Next', !name.trim() || !numberId || !templateId || Boolean(blocker))}
        </>
      )}

      {step === 'audience' && (
        <>
          <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto p-4" role="radiogroup" aria-label="Audience">
            {(
              [
                ['SEGMENT', 'A saved segment'],
                ['TAG', 'Contacts with a tag'],
                ['ALL_OPTED_IN', 'All opted-in contacts'],
                ['OTHER', 'Another audience (an uploaded list or several rules)'],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex min-h-11 items-center gap-3 rounded-md border px-3 text-sm">
                <input type="radio" name="audience" className="h-5 w-5" checked={audience === value} onChange={() => setAudience(value)} />
                {label}
              </label>
            ))}
            {audience === 'SEGMENT' && (
              <NativeSelect aria-label="Segment" className="min-h-11" value={segmentId} onChange={(e) => setSegmentId(e.target.value)}>
                <option value="">Choose a segment</option>
                {segments.data?.items.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </NativeSelect>
            )}
            {audience === 'TAG' && (
              <NativeSelect aria-label="Tag" className="min-h-11" value={tagName} onChange={(e) => setTagName(e.target.value)}>
                <option value="">Choose a tag</option>
                {tags.data?.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name} ({t.contactCount})
                  </option>
                ))}
              </NativeSelect>
            )}
            {audience === 'OTHER' && (
              <div className="grid gap-2 rounded-md border bg-muted/40 p-3 text-sm" data-testid="finish-on-computer">
                <p>Uploaded lists and audiences with several rules are set up on a computer.</p>
                <Button
                  variant="outline"
                  className="min-h-11"
                  disabled={busy || !online}
                  onClick={() => finishOnComputer.mutate('Uploaded lists and audiences with several rules are set up on a computer.')}
                >
                  Save as a draft for a computer
                </Button>
              </div>
            )}
          </div>
          {footer('basics', () => setStep('variables'), 'Next', audience === 'OTHER' || (audience === 'SEGMENT' && !segmentId) || (audience === 'TAG' && !tagName))}
        </>
      )}

      {step === 'variables' && (
        <>
          <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4">
            {(template?.variables.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">This template has no variables.</p>}
            {template?.variables.map((v) => {
              const m = mapping[v.key] ?? { source: 'field', key: '', value: '', fallback: '' };
              return (
                <fieldset key={v.key} className="grid gap-2 rounded-md border p-3" data-testid={`phone-mapping-${v.key}`}>
                  <legend className="px-1 text-sm font-medium">
                    {v.key} <span className="font-normal text-muted-foreground">(e.g. {v.example})</span>
                  </legend>
                  <NativeSelect aria-label="Value from" className="min-h-11" value={m.source} onChange={(e) => setMap(v.key, { source: e.target.value as Mapping['source'], key: '', value: '' })}>
                    {SOURCES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </NativeSelect>
                  {m.source === 'field' && (
                    <NativeSelect aria-label="Field" className="min-h-11" value={m.key} onChange={(e) => setMap(v.key, { key: e.target.value })}>
                      <option value="">Choose a field</option>
                      <option value="name">Name</option>
                      <option value="phone">Phone number</option>
                    </NativeSelect>
                  )}
                  {m.source === 'attribute' && (
                    <NativeSelect aria-label="Attribute" className="min-h-11" value={m.key} onChange={(e) => setMap(v.key, { key: e.target.value })}>
                      <option value="">Choose an attribute</option>
                      {attributes.data?.map((a) => (
                        <option key={a.id} value={a.key}>
                          {a.label}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                  {m.source === 'global' && (
                    <NativeSelect aria-label="Global attribute" className="min-h-11" value={m.key} onChange={(e) => setMap(v.key, { key: e.target.value })}>
                      <option value="">Choose a global attribute</option>
                      {globals.data?.items.map((g) => (
                        <option key={g.id} value={g.key}>
                          {g.key}
                        </option>
                      ))}
                    </NativeSelect>
                  )}
                  {m.source === 'static' ? (
                    <Input aria-label="Text" className="min-h-11" value={m.value} maxLength={1024} onChange={(e) => setMap(v.key, { value: e.target.value })} />
                  ) : (
                    <Input aria-label="If empty, use" placeholder="If empty, use…" className="min-h-11" value={m.fallback} maxLength={1024} onChange={(e) => setMap(v.key, { fallback: e.target.value })} />
                  )}
                </fieldset>
              );
            })}
          </div>
          {footer('audience', () => review.mutate(), review.isPending ? 'Checking…' : 'Review', !(template?.variables ?? []).every((v) => mappingComplete(mapping[v.key])))}
        </>
      )}

      {step === 'review' && estimate && (
        <>
          <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 text-sm">
            <div className="rounded-md border p-3">
              <p className="text-xs text-muted-foreground">Will receive it</p>
              <p className="text-2xl font-semibold" data-testid="phone-eligible-count">
                {estimate.eligible}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-2" data-testid="phone-exclusions">
              <div className="rounded-md bg-muted/50 p-2">
                <dt className="text-xs text-muted-foreground">Opted out</dt>
                <dd className="font-medium">{estimate.excluded.optedOut}</dd>
              </div>
              <div className="rounded-md bg-muted/50 p-2">
                <dt className="text-xs text-muted-foreground">No opt-in for marketing</dt>
                <dd className="font-medium">{estimate.excluded.noOptIn}</dd>
              </div>
              <div className="rounded-md bg-muted/50 p-2">
                <dt className="text-xs text-muted-foreground">Invalid numbers</dt>
                <dd className="font-medium">{estimate.excluded.invalidNumber}</dd>
              </div>
              <div className="rounded-md bg-muted/50 p-2">
                <dt className="text-xs text-muted-foreground">Estimated cost</dt>
                <dd className="font-medium" data-testid="phone-estimated-cost">
                  {estimate.estimatedCostUsd !== undefined ? `$${estimate.estimatedCostUsd.toFixed(2)}` : 'No rates set'}
                </dd>
              </div>
            </dl>
            {estimate.messagingLimitWarning && <p className="rounded-md bg-warning/20 p-2">{estimate.messagingLimitWarning}</p>}
            {estimate.previews[0] && (
              <div className="rounded-md border p-3">
                <p className="text-xs text-muted-foreground">Preview for {estimate.previews[0].phoneMasked}</p>
                <p className="whitespace-pre-wrap">{estimate.previews[0].text}</p>
              </div>
            )}
            <div className="grid gap-1">
              <Label htmlFor="broadcast-when">Send later (optional)</Label>
              <Input id="broadcast-when" type="datetime-local" className="min-h-11" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} />
            </div>
          </div>
          {footer('variables', () => launch.mutate(), scheduleAt ? 'Schedule' : 'Send now', estimate.eligible === 0)}
        </>
      )}

      {step === 'done' && result && (
        <div className="grid content-start gap-3 p-4 text-sm" data-testid="broadcast-done">
          {result.draft ? (
            <>
              <p className="font-medium">Saved as a draft.</p>
              <p className="text-muted-foreground">{result.reason} Finish it on a computer.</p>
            </>
          ) : (
            <p className="font-medium">{scheduleAt ? 'The broadcast is scheduled.' : 'The broadcast is on its way.'}</p>
          )}
          <a href={`/campaigns/${result.campaign.id}`} className="flex min-h-11 items-center justify-center rounded-md border font-medium">
            Open on the full page
          </a>
        </div>
      )}
    </div>
  );
}
