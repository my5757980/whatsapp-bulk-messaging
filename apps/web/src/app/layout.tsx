import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { APP_THEME_COLOR } from '@/lib/app/brand';
import { Providers } from './providers';
import './globals.css';

// Self-hosted variable fonts, so builds and pages need no network (012 R2). Feature 013 (DESIGN.md, Type):
// Atkinson Hyperlegible Next for everything people read and type (phone numbers, codes and names stay
// unambiguous), Bricolage Grotesque for headings and key numbers, and the Mono cut only for codes and
// template variables (not preloaded: few pages show it).
const body = localFont({
  src: './fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2',
  variable: '--font-body',
  weight: '200 800',
  display: 'swap',
});
const headline = localFont({
  src: './fonts/bricolage-grotesque-latin-wght-normal.woff2',
  variable: '--font-headline',
  weight: '200 800',
  display: 'swap',
});
const code = localFont({
  src: './fonts/atkinson-hyperlegible-mono-latin-wght-normal.woff2',
  variable: '--font-code',
  weight: '200 800',
  display: 'swap',
  preload: false,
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
    <html lang="en" className={`${body.variable} ${headline.variable} ${code.variable}`}>
      <body className="min-h-screen font-sans antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Providers>
          {children}
        </Providers>
        <Toaster />
      </body>
    </html>
  );
}
