import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PageTransition } from '@/components/motion/page-transition';
import { PhoneProviders } from '@/components/mobile/phone-providers';

// Feature 011 (research R2): the phone app, next to the desktop pages. Its HTML holds no personal data,
// so the service worker may keep it for opening offline.
export const metadata: Metadata = {
  title: 'App',
};

export default function PhoneLayout({ children }: { children: ReactNode }) {
  // Feature 012 (T058): the same page change as the dashboard, off with reduced motion.
  return (
    <PhoneProviders>
      <PageTransition>{children}</PageTransition>
    </PhoneProviders>
  );
}
