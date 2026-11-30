import { StatusBadge } from '@/components/ui/status-badge';
import type { FlowSummary } from '@/lib/flows';

/** Draft, published (with the version customers meet) or unpublished, in the one status language (012, T052). */
export function FlowStatusBadge({ flow }: { flow: Pick<FlowSummary, 'status' | 'publishedVersion'> }) {
  const version = flow.status === 'PUBLISHED' && flow.publishedVersion ? ` · v${flow.publishedVersion.number}` : '';
  return <StatusBadge domain="flow" value={flow.status} label={`${flow.status === 'PUBLISHED' ? 'Published' : flow.status === 'UNPUBLISHED' ? 'Unpublished' : 'Draft'}${version}`} />;
}
