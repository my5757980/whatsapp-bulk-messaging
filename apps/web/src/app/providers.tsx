'use client';

import type { ReactNode } from 'react';
import { QueryProvider } from '@/lib/query';

// Feature 012: the tooltip provider lives in the dashboard's AppShell, the only place with tooltips, so
// the sign-in, invite and phone app pages do not load the tooltip code (FR-034).
export function Providers({ children }: { children: ReactNode }) {
  return <QueryProvider>{children}</QueryProvider>;
}
