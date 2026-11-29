import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PhoneProviders } from '@/components/mobile/phone-providers';

// Feature 011 (research R2): the phone app, next to the desktop pages. Its HTML holds no personal data,
// so the service worker may keep it for opening offline.
export const metadata: Metadata = {
  title: 'App',
};

export default function PhoneLayout({ children }: { children: ReactNode }) {
  return <PhoneProviders>{children}</PhoneProviders>;
}
