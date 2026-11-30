'use client';

import type { Permission } from '@wbm/shared';
import type { ReactNode } from 'react';
import { EmptyState } from '@/components/ui/empty-state';
import { PageSkeleton } from '@/components/ui/skeleton';
import { usePermissions } from '@/lib/permissions';

/**
 * Page-level gate (T180): the server enforces permissions; this avoids showing dead-end pages.
 * Feature 012 (FR-021, FR-025): a page-shaped skeleton while the member loads, and the designed
 * "no access" state with the same words as before.
 */
export function RequirePermission({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { ready, can } = usePermissions();
  if (!ready) return <PageSkeleton />;
  if (!can(permission)) {
    return (
      <div role="alert" className="rounded-xl border bg-card shadow-soft">
        <EmptyState variant="no-access" title="Your role does not have access to this page." description="Ask an admin if you need it." />
      </div>
    );
  }
  return <>{children}</>;
}
