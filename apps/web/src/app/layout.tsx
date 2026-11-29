import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'WhatsApp Bulk Messaging',
  description: 'Internal platform for WhatsApp template broadcasts',
  // Feature 011 (research R1): the iPhone home screen app; the manifest names it (app/manifest.ts).
  appleWebApp: { capable: true, statusBarStyle: 'default' },
  icons: { apple: '/app-icon/180' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#008b52',
  viewportFit: 'cover',
  // The keyboard shrinks the page, so the phone composer stays above it (FR-009).
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <Providers>{children}</Providers>
        <Toaster />
      </body>
    </html>
  );
}
