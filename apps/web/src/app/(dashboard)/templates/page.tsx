'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/ui/status-badge';
import { toast } from '@/components/ui/toaster';
import { STAGGER_CLASS, staggerStyle } from '@/lib/design/motion';
import { api } from '@/lib/api-client';
import { errorMessage, toastError } from '@/lib/errors';
import { formatDateTime, titleCase } from '@/lib/format';
import { Can, usePermissions } from '@/lib/permissions';
import { queryKeys } from '@/lib/query';
import type { Template } from '@/lib/types';

const GRID = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3 wide:grid-cols-4';

function TemplatesSkeleton() {
  return (
    <div className={GRID} role="status" aria-busy="true">
      <span className="sr-only">Loading templates</span>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="grid gap-3 rounded-xl border bg-card p-4 shadow-soft">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="h-20 w-full rounded-lg" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      ))}
    </div>
  );
}

/** One template as a card: name, kind, status and the message as it reads in WhatsApp. */
function TemplateCard({ template: t }: { template: Template }) {
  const body = t.components.find((c) => c.type.toUpperCase() === 'BODY')?.text ?? '';
  return (
    <article className="group relative grid content-start gap-3 rounded-xl border bg-card p-4 shadow-soft transition-[box-shadow,transform] duration-150 hover:-translate-y-px hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate font-sans text-sm font-semibold">
            <Link href={`/templates/${t.id}`} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">
              {t.name}
            </Link>
          </h2>
          <p className="text-xs text-muted-foreground">
            {titleCase(t.category)} · {t.language}
          </p>
        </div>
        <StatusBadge domain="template" value={t.status} label={titleCase(t.status)} />
      </div>
      <p className="line-clamp-3 min-h-[4.5rem] whitespace-pre-line rounded-lg rounded-tl-sm bg-primary-soft/60 px-3 py-2 text-sm text-foreground [overflow-wrap:anywhere]">{body || 'No message text'}</p>
      {t.rejectionReason ? <p className="text-xs text-destructive">{t.rejectionReason}</p> : null}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span className="truncate">{t.variables.length ? `Variables: ${t.variables.map((v) => v.key).join(', ')}` : 'No variables'}</span>
        <span>Synced {formatDateTime(t.lastSyncedAt)}</span>
      </div>
    </article>
  );
}

/** Templates list with Meta sync (T108) and links to the editor and details (US3; feature 012, T038: a card grid). */
export default function TemplatesPage() {
  const queryClient = useQueryClient();
  const { can } = usePermissions();
  const templates = useQuery({ queryKey: queryKeys.templates(), queryFn: () => api<Template[]>('/templates') });
  const sync = useMutation({
    mutationFn: () => api<{ created: number; updated: number }>('/templates/sync', { method: 'POST' }),
    onSuccess: (r) => {
      toast.success(`Templates synced: ${r.created} new, ${r.updated} updated`);
      void queryClient.invalidateQueries({ queryKey: ['templates'] });
    },
    onError: toastError,
  });
  const newTemplate = (
    <Button asChild>
      <Link href="/templates/new">
        <Plus className="h-4 w-4" aria-hidden />
        New template
      </Link>
    </Button>
  );

  return (
    <div className="grid gap-6" data-pattern="L">
      <PageHeader
        title="Templates"
        description="Message templates approved by Meta can be used in campaigns."
        primary={<Can permission="templates.manage">{newTemplate}</Can>}
        actions={[
          <Button key="sync" variant="outline" onClick={() => sync.mutate()} disabled={sync.isPending}>
            <RefreshCw className={sync.isPending ? 'h-4 w-4 motion-safe:animate-spin' : 'h-4 w-4'} aria-hidden /> {sync.isPending ? 'Syncing…' : 'Sync from Meta'}
          </Button>,
          <Button key="samples" variant="outline" asChild>
            <Link href="/templates/samples">Samples</Link>
          </Button>,
        ]}
      />
      {templates.isLoading ? (
        <TemplatesSkeleton />
      ) : templates.error ? (
        <EmptyState variant="error" title="The templates could not load" description={errorMessage(templates.error)} action={<Button onClick={() => void templates.refetch()}>Try again</Button>} />
      ) : !templates.data?.length ? (
        <EmptyState
          art="templates"
          title="No templates yet."
          description="Connect a number, then sync from Meta with the button above, or start from a sample."
          action={
            can('templates.manage') ? (
              <Button asChild>
                <Link href="/templates/new">Create your first template</Link>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className={GRID} aria-label="Templates">
          {templates.data.map((t, index) => (
            <li key={t.id} className={`grid min-w-0 ${STAGGER_CLASS}`} style={staggerStyle(index)}>
              <TemplateCard template={t} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
