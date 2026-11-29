'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { parseVCards, PHONE_IMPORT_MAX_NAME, PHONE_IMPORT_MAX_PEOPLE, PHONE_IMPORT_MAX_PHONE_LENGTH, PHONE_IMPORT_MAX_PHONES, type PhoneImportResult, type PhoneImportSkipReason } from '@wbm/shared';
import { useState, useSyncExternalStore } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import { ApiError } from '@/lib/api-client';
import { appApi } from '@/lib/app/api';
import { OFFLINE_REASON, useOnline } from '@/lib/app/online';
import { ScreenHeader } from '../screen-header';

// Feature 011 (US7, T060, research R6): people from the phone's address book (the Contact Picker, where
// the browser has it) or a contact card file. Only names and numbers leave the phone; a dry run shows
// each number's result before anything is imported (FR-029 – FR-031).

type Person = { name: string | null; phones: string[] };
type ContactsManager = { select: (properties: string[], options: { multiple: boolean }) => Promise<Array<{ name?: string[]; tel?: string[] }>> };

const noSubscribe = () => () => undefined;
const REASON: Record<PhoneImportSkipReason, string> = {
  invalid: 'not a valid number',
  not_mobile: 'not a mobile number',
  duplicate_in_import: 'already in this list',
};

function contactsManager(): ContactsManager | null {
  const manager = (navigator as Navigator & { contacts?: Partial<ContactsManager> }).contacts;
  return manager && typeof manager.select === 'function' ? (manager as ContactsManager) : null;
}

/** Keeps each person within the request limits (data-model §3). */
function tidy(people: Person[]): Person[] {
  return people
    .map((p) => ({
      name: p.name?.trim().slice(0, PHONE_IMPORT_MAX_NAME) || null,
      phones: p.phones.map((phone) => phone.trim().slice(0, PHONE_IMPORT_MAX_PHONE_LENGTH)).filter((phone) => phone.length >= 3).slice(0, PHONE_IMPORT_MAX_PHONES),
    }))
    .filter((p) => p.phones.length > 0)
    .slice(0, PHONE_IMPORT_MAX_PEOPLE);
}

export function PhoneImportScreen() {
  const queryClient = useQueryClient();
  const online = useOnline();
  const canPick = useSyncExternalStore(noSubscribe, () => contactsManager() !== null, () => false);
  const [from, setFrom] = useState<'PICKER' | 'VCARD'>('PICKER');
  const [people, setPeople] = useState<Person[] | null>(null);
  const [consent, setConsent] = useState(false);
  const [preview, setPreview] = useState<PhoneImportResult | null>(null);
  const [result, setResult] = useState<PhoneImportResult | null>(null);

  const check = useMutation({
    mutationFn: (args: { list: Person[]; source: 'PICKER' | 'VCARD' }) => appApi.phoneImport({ from: args.source, consentConfirmed: false, dryRun: true, people: args.list }),
    onSuccess: setPreview,
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'The numbers could not be checked'),
  });
  const save = useMutation({
    mutationFn: () => appApi.phoneImport({ from, consentConfirmed: consent, people: people ?? [] }),
    onSuccess: (answer) => {
      setResult(answer);
      void queryClient.invalidateQueries({ queryKey: ['contacts'] });
    },
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'The contacts could not be imported'),
  });

  const start = (list: Person[], source: 'PICKER' | 'VCARD') => {
    const kept = tidy(list);
    if (kept.length === 0) {
      toast.error('No phone numbers were found.');
      return;
    }
    setFrom(source);
    setPeople(kept);
    setPreview(null);
    setResult(null);
    check.mutate({ list: kept, source });
  };

  const pick = async () => {
    const manager = contactsManager();
    if (!manager) return;
    try {
      const picked = await manager.select(['name', 'tel'], { multiple: true });
      start(picked.map((p) => ({ name: p.name?.[0] ?? null, phones: p.tel ?? [] })), 'PICKER');
    } catch {
      // The member closed the picker.
    }
  };

  const readFile = async (file: File) => {
    const people = parseVCards(await file.text()).map((p) => ({ name: p.name, phones: p.phones.map((phone) => phone.value) }));
    start(people, 'VCARD');
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ScreenHeader title="Import contacts" back="/m/contacts" />
      <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-4 text-sm">
        {!online && <p className="text-muted-foreground">{OFFLINE_REASON}</p>}
        {!result && (
          <div className="grid gap-2">
            {canPick && (
              <Button className="min-h-11" onClick={() => void pick()} disabled={!online || check.isPending}>
                Import from phone
              </Button>
            )}
            <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-md border px-3 font-medium">
              Import a contact card file (.vcf)
              <input
                type="file"
                accept=".vcf,text/vcard,text/x-vcard"
                className="sr-only"
                data-testid="vcard-input"
                disabled={!online || check.isPending}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) void readFile(file);
                }}
              />
            </label>
            <p className="text-xs text-muted-foreground">Only the names and phone numbers you choose leave this phone.</p>
          </div>
        )}

        {check.isPending && <p className="text-muted-foreground">Checking the numbers…</p>}

        {preview && !result && (
          <section className="grid gap-3" aria-label="Check before importing">
            <p data-testid="import-preview-summary">
              {preview.imported} new · {preview.matched} already contacts · {preview.skipped.length} skipped
            </p>
            <ul className="grid gap-1" data-testid="import-preview">
              {preview.checked.map((row, i) => (
                <li key={`${row.phone}-${i}`} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate">{row.name ?? 'No name'}</span>
                    <span className="block text-xs text-muted-foreground">{row.phone}</span>
                  </span>
                  <Badge variant={row.result === 'skipped' ? 'secondary' : 'outline'}>
                    {row.result === 'new' ? 'New' : row.result === 'existing' ? 'Already a contact' : `Skipped: ${REASON[row.reason!]}`}
                  </Badge>
                </li>
              ))}
            </ul>
            <label className="flex min-h-11 items-start gap-3 rounded-md border p-3">
              <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>These people agreed to receive WhatsApp messages from us. Without this, they are added with unknown consent and get no marketing.</span>
            </label>
            <Button className="min-h-11" onClick={() => save.mutate()} disabled={!online || save.isPending || preview.imported + preview.matched === 0}>
              {save.isPending ? 'Importing…' : 'Import'}
            </Button>
          </section>
        )}

        {result && (
          <section className="grid gap-3" aria-label="Import result" data-testid="import-result">
            <p className="font-medium">
              {result.imported} imported · {result.matched} matched · {result.skipped.length} skipped
            </p>
            {result.skipped.length > 0 && (
              <ul className="grid gap-1">
                {result.skipped.map((s, i) => (
                  <li key={`${s.phone}-${i}`} className="text-muted-foreground">
                    {s.name ?? 'No name'} · {s.phone}: {REASON[s.reason]}
                  </li>
                ))}
              </ul>
            )}
            <Button variant="outline" className="min-h-11" onClick={() => { setPeople(null); setPreview(null); setResult(null); setConsent(false); }}>
              Import more
            </Button>
          </section>
        )}
      </div>
    </div>
  );
}
