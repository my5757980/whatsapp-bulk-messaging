import { StatusBadge } from '@/components/ui/status-badge';
import type { AgentSummary } from '@/lib/ai';

/** Draft, published (with the version customers meet) or unpublished, in the one status language (012, T052). */
export function AgentStatusBadge({ agent }: { agent: Pick<AgentSummary, 'status' | 'publishedVersion'> }) {
  const version = agent.status === 'PUBLISHED' && agent.publishedVersion ? ` · v${agent.publishedVersion.number}` : '';
  return <StatusBadge domain="agent" value={agent.status} label={`${agent.status === 'PUBLISHED' ? 'Published' : agent.status === 'UNPUBLISHED' ? 'Unpublished' : 'Draft'}${version}`} />;
}
