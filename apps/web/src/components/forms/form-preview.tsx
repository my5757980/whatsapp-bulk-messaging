'use client';

import type { FormField, FormFieldType, FormModel } from '@wbm/shared';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Screen = FormModel['screens'][number];

const PLACEHOLDER: Partial<Record<FormFieldType, string>> = {
  shortText: 'Type here',
  longText: 'Type here',
  email: 'name@example.com',
  phone: '+971 50 000 0000',
  number: '0',
  dropdown: 'Choose one',
  date: 'Choose a date',
};
const SHOWN_OPTIONS = 6;

/**
 * The form as customers meet it in WhatsApp (feature 012, T044): one screen at a time inside a phone frame,
 * with its heading, text, fields and button, updated as the builder changes. Drawn, not interactive:
 * nothing here is sent.
 */
export function FormPreview({ screens }: { screens: Screen[] }) {
  const [index, setIndex] = useState(0);
  const at = Math.min(index, Math.max(screens.length - 1, 0));
  const screen = screens[at];
  if (!screen) return null;

  return (
    <section className="grid gap-3" aria-labelledby="form-preview-title" data-testid="form-preview">
      <div className="flex items-center justify-between gap-2">
        <h2 id="form-preview-title" className="font-display text-base font-semibold">
          Preview
        </h2>
        <span className="text-xs text-muted-foreground" data-testid="form-preview-screen">
          Screen {at + 1} of {screens.length}
        </span>
      </div>
      <div className="mx-auto w-full max-w-[20rem] rounded-[1.75rem] border-[6px] border-ink bg-ink shadow-raised">
        <div className="flex h-[30rem] flex-col overflow-hidden rounded-[1.3rem] bg-card">
          <div className="flex items-center gap-2 border-b px-3 py-2.5">
            <span aria-hidden className="w-5 text-lg leading-none text-muted-foreground">
              ×
            </span>
            <p className="min-w-0 flex-1 truncate text-center text-sm font-semibold">{screen.title || 'Untitled screen'}</p>
            <span aria-hidden className="w-5" />
          </div>
          <div className="grid flex-1 content-start gap-3 overflow-y-auto px-4 py-3 text-sm">
            {screen.heading ? <p className="font-display text-base font-semibold">{screen.heading}</p> : null}
            {screen.text ? <p className="whitespace-pre-wrap text-muted-foreground">{screen.text}</p> : null}
            {screen.fields.map((field, i) => (
              <PreviewField key={`${field.key}-${i}`} field={field} />
            ))}
            {!screen.fields.length && !screen.heading && !screen.text ? <p className="text-muted-foreground">Add fields to see them here.</p> : null}
          </div>
          <div className="border-t p-3">
            <div className="rounded-full bg-primary py-2.5 text-center text-sm font-semibold text-primary-foreground">{screen.button || 'Continue'}</div>
          </div>
        </div>
      </div>
      {screens.length > 1 ? (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setIndex(Math.max(at - 1, 0))} disabled={at === 0}>
            Previous screen
          </Button>
          <Button variant="outline" size="sm" onClick={() => setIndex(Math.min(at + 1, screens.length - 1))} disabled={at === screens.length - 1}>
            Next screen
          </Button>
        </div>
      ) : null}
      <p className="text-xs text-muted-foreground">How customers see the form in WhatsApp. Nothing here is sent.</p>
    </section>
  );
}

function PreviewField({ field }: { field: FormField }) {
  const label = field.label || field.key;
  if (field.type === 'singleChoice' || field.type === 'multipleChoice') {
    const options = field.options ?? [];
    return (
      <div className="grid gap-1.5">
        <p className="text-xs font-medium">
          {label}
          {field.required ? '' : ' (optional)'}
        </p>
        {options.slice(0, SHOWN_OPTIONS).map((option) => (
          <span key={option.id} className="flex items-center gap-2 rounded-lg border px-3 py-2">
            <span aria-hidden className={cn('h-4 w-4 shrink-0 border-2 border-muted-foreground', field.type === 'singleChoice' ? 'rounded-full' : 'rounded')} />
            <span className="min-w-0 truncate">{option.title}</span>
          </span>
        ))}
        {options.length > SHOWN_OPTIONS ? <span className="text-xs text-muted-foreground">and {options.length - SHOWN_OPTIONS} more</span> : null}
      </div>
    );
  }
  if (field.type === 'optIn') {
    return (
      <span className="flex items-start gap-2">
        <span aria-hidden className="mt-0.5 h-4 w-4 shrink-0 rounded border-2 border-muted-foreground" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <div className="grid gap-1">
      <span className="grid rounded-lg border px-3 pb-2 pt-1.5">
        <span className="text-[11px] text-muted-foreground">
          {label}
          {field.required ? '' : ' (optional)'}
        </span>
        <span className="flex items-center justify-between gap-2 text-muted-foreground">
          <span className="truncate">{PLACEHOLDER[field.type] ?? ''}</span>
          {field.type === 'dropdown' || field.type === 'date' ? <ChevronDown aria-hidden className="h-4 w-4 shrink-0" /> : null}
        </span>
      </span>
      {field.helper ? <span className="px-1 text-[11px] text-muted-foreground">{field.helper}</span> : null}
    </div>
  );
}
