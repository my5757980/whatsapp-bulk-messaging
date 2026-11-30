import type { ReactNode } from 'react';
import { AppShell } from '@/components/shell/app-shell';
import { DEFAULT_APP_NAME } from '@/lib/app/brand';

// Feature 012 (FR-016): the frame shows the company's name from the APP_NAME setting, read when the page
// is served (as the 011 manifest does), so one build serves any company.
export const dynamic = 'force-dynamic';

/** Authenticated shell with a permission-filtered menu (T070; redesigned in feature 012, T028). */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  const appName = process.env.APP_NAME?.trim() || DEFAULT_APP_NAME;
  return <AppShell appName={appName}>{children}</AppShell>;
}
