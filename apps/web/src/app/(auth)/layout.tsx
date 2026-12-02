import type { ReactNode } from 'react';
import { AuthFrame } from '@/components/auth/auth-frame';
import { DEFAULT_APP_NAME } from '@/lib/app/brand';

// The company's own name (APP_NAME) is read when the page is served, like the dashboard's.
export const dynamic = 'force-dynamic';

/**
 * Sign-in and invitations (feature 012, T053, pattern A; feature 013, US4): the layered-paper art beside the
 * form from 1024 px, a short strip of it above the form on phones (components/auth/auth-frame.tsx). The forms
 * themselves keep their labels and steps.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  const appName = process.env.APP_NAME?.trim() || DEFAULT_APP_NAME;
  return <AuthFrame appName={appName}>{children}</AuthFrame>;
}
