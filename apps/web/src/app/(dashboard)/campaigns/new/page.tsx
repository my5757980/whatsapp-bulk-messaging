'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Eye } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { AudienceStep } from '@/components/campaigns/wizard/audience-step';
import { BasicsStep } from '@/components/campaigns/wizard/basics-step';
import { MappingStep } from '@/components/campaigns/wizard/mapping-step';
import { ReviewStep } from '@/components/campaigns/wizard/review-step';
import { RequirePermission } from '@/components/require-permission';
import { componentsToDraft, TemplatePreview } from '@/components/templates/template-preview';
import { PageHeader } from '@/components/ui/page-header';
import { PageSkeleton } from '@/components/ui/skeleton';
import { markMoment } from '@/lib/moments';
import { api } from '@/lib/api-client';
import { queryKeys } from '@/lib/query';
import type { CampaignDetail, Template } from '@/lib/types';
import { cn } from '@/lib/utils';

const STEPS = ['Basics', 'Audience', 'Variables', 'Review'];

/** New campaign wizard (T109, T110). Progress lives in the URL, so a reload resumes the draft. */
export default function NewCampaignPage() {
  return (
    <RequirePermission permission="campaigns.manage">
      <Suspense fallback={<PageSkeleton variant="form" />}>
        <Wizard />
      </Suspense>
    </RequirePermission>
  );
}

/** The steps (feature 012, T036): numbered dots joined by a line; on phones the labels shorten to the current one. */
function Steps({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-1.5 sm:gap-2" aria-label="Steps">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const here = n === current;
        return (
          <li key={label} aria-current={here ? 'step' : undefined} className={cn('flex min-w-0 items-center gap-1.5 sm:gap-2', n < STEPS.length && 'flex-1')}>
            <span
              className={cn(
                'grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold transition-colors duration-200',
                here && 'bg-primary text-primary-foreground shadow-soft ring-4 ring-primary/15',
                done && 'bg-primary-soft text-primary-soft-foreground',
                !here && !done && 'border bg-card text-muted-foreground',
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" aria-hidden /> : n}
            </span>
            <span className={cn('truncate text-sm', here ? 'font-medium text-foreground' : 'text-muted-foreground max-sm:sr-only')}>
              {n}. {label}
            </span>
            {/* Feature 013 (DESIGN.md "Motion"): the line to the next step fills from the left when this step is done. */}
            {n < STEPS.length && (
              <span aria-hidden className="relative h-0.5 min-w-3 flex-1 overflow-hidden rounded-full bg-border">
                <span className={cn('absolute inset-0 origin-left rounded-full bg-primary transition-transform duration-(--dur-emphasis) ease-(--ease-out-expo)', done ? 'scale-x-100' : 'scale-x-0')} />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * How the message will look (feature 012, T036): a column beside the form from 1280 px; above the form on
 * smaller screens, folded until asked for. One copy in the page, placed by the grid.
 */
function MessagePreview({ templateId }: { templateId: string | null }) {
  const [open, setOpen] = useState(false);
  const templates = useQuery({
    queryKey: queryKeys.templates({ status: 'APPROVED' }),
    queryFn: () => api<Template[]>('/templates?status=APPROVED'),
  });
  const template = templates.data?.find((t) => t.id === templateId);
  return (
    <aside aria-label="Campaign message" className="min-w-0 xl:sticky xl:top-24 xl:order-last xl:self-start">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-lg border bg-card px-4 py-3 text-sm font-medium shadow-soft max-lg:min-h-11 xl:hidden"
      >
        <span className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-primary" aria-hidden />
          {open ? 'Hide the message preview' : 'Preview the message'}
        </span>
        <span className="truncate text-xs font-normal text-muted-foreground">{template?.name ?? 'No template yet'}</span>
      </button>
      <div className={cn('mt-3 rounded-xl border bg-card p-4 shadow-soft xl:mt-0 xl:block', open ? 'block' : 'hidden')}>
        <p className="mb-3 text-xs font-semibold text-muted-foreground">Preview</p>
        {template ? (
          <TemplatePreview draft={componentsToDraft(template.components)} />
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">Choose a template to see the message your contacts get.</p>
        )}
      </div>
    </aside>
  );
}

function Wizard() {
  const router = useRouter();
  const params = useSearchParams();
  const queryClient = useQueryClient();
  const id = params.get('id');
  const step = Math.min(4, Math.max(1, Number(params.get('step') ?? 1) || 1));
  const go = (campaignId: string, next: number) => router.replace(`/campaigns/new?id=${campaignId}&step=${next}`);
  // The template picked in step 1, before it is saved.
  const [picked, setPicked] = useState<string | null>(null);

  const campaign = useQuery({
    queryKey: queryKeys.campaign(id ?? 'new'),
    queryFn: () => api<CampaignDetail>(`/campaigns/${id}`),
    enabled: Boolean(id),
  });

  if (id && campaign.isLoading) return <PageSkeleton variant="form" label="Loading the draft" />;
  if (campaign.data && campaign.data.state !== 'DRAFT') {
    router.replace(`/campaigns/${campaign.data.id}`);
    return null;
  }
  const effectiveStep = campaign.data ? step : 1;
  const previewTemplate = (effectiveStep === 1 ? picked : null) ?? campaign.data?.templateId ?? null;

  return (
    <div className="grid gap-6" data-pattern="W">
      <PageHeader title={campaign.data ? campaign.data.name : 'New campaign'} description="Four short steps: what to send, to whom, the personal details, and when.">
        <Steps current={effectiveStep} />
      </PageHeader>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start 2xl:grid-cols-[minmax(0,1fr)_24rem]">
        <MessagePreview templateId={previewTemplate} />
        <div className="min-w-0">
          {effectiveStep === 1 ? (
            <BasicsStep
              campaign={campaign.data}
              onTemplateChange={(templateId) => setPicked(templateId || null)}
              onSaved={(c) => {
                void queryClient.invalidateQueries({ queryKey: queryKeys.campaign(c.id) });
                go(c.id, 2);
              }}
            />
          ) : null}
          {effectiveStep === 2 && campaign.data ? <AudienceStep campaign={campaign.data} onBack={() => go(campaign.data.id, 1)} onDone={() => go(campaign.data.id, 3)} /> : null}
          {effectiveStep === 3 && campaign.data ? <MappingStep campaign={campaign.data} onBack={() => go(campaign.data.id, 2)} onDone={() => go(campaign.data.id, 4)} /> : null}
          {effectiveStep === 4 && campaign.data ? (
            <ReviewStep
              campaign={campaign.data}
              onBack={() => go(campaign.data.id, 3)}
              onLaunched={(c) => {
                // The cached copy is still the draft; without this the detail page shows "still a draft"
                // (no refetch for 10 s and no polling for drafts) instead of the running or scheduled campaign.
                queryClient.removeQueries({ queryKey: queryKeys.campaign(c.id), exact: true });
                void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
                markMoment({ kind: 'campaign-sent', id: c.id });
                router.push(`/campaigns/${c.id}`);
              }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
