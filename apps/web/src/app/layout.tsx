import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { MotionProvider } from '@/components/motion/motion-provider';
import { Toaster } from '@/components/ui/toaster';
import { APP_THEME_COLOR } from '@/lib/app/brand';
import { Providers } from './providers';
import './globals.css';

// Feature 012 (research R2): self-hosted variable fonts, so builds and pages need no network.
const inter = localFont({
  src: './fonts/inter-latin-wght-normal.woff2',
  variable: '--font-inter',
  weight: '100 900',
  display: 'swap',
});
const jakarta = localFont({
  src: './fonts/plus-jakarta-sans-latin-wght-normal.woff2',
  variable: '--font-jakarta',
  weight: '200 800',
  display: 'swap',
});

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
  themeColor: APP_THEME_COLOR,
  viewportFit: 'cover',
  // The keyboard shrinks the page, so the phone composer stays above it (FR-009).
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Providers>
          <MotionProvider>{children}</MotionProvider>
        </Providers>
        <Toaster />
      </body>
    </html>
  );
}
