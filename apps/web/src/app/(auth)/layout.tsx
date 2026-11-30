import { MessagesSquare, Send, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { Logo } from '@/components/brand/logo';
import { SignInIllustration } from '@/components/illustrations';
import { DEFAULT_APP_NAME } from '@/lib/app/brand';

// The company's own name (APP_NAME) is read when the page is served, like the dashboard's.
export const dynamic = 'force-dynamic';

const POINTS = [
  { icon: Send, text: 'Campaigns that reach the right contacts, with every delivery and reply counted.' },
  { icon: MessagesSquare, text: 'Live chat for the whole team, with bots and AI that hand over at the right time.' },
  { icon: Sparkles, text: 'Ads, payments, forms and reports in the same place.' },
];

/**
 * Sign-in and invitations (feature 012, T053, pattern A): the brand panel beside the form from 1024 px, with
 * the logo, the company's name, three plain lines on what the platform does and an original picture;
 * on phones a compact header above the form. The forms themselves keep their labels and steps.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  const appName = process.env.APP_NAME?.trim() || DEFAULT_APP_NAME;
  return (
    <main id="main" className="grid min-h-dvh bg-background lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <section
        aria-label={appName}
        className="relative hidden overflow-hidden bg-ink p-10 text-ink-foreground lg:flex lg:flex-col lg:justify-between xl:p-14"
        style={{
          backgroundImage:
            'radial-gradient(55% 45% at 15% 10%, color-mix(in oklch, var(--primary-bright) 32%, transparent), transparent 70%), radial-gradient(45% 40% at 95% 95%, color-mix(in oklch, var(--ai) 30%, transparent), transparent 70%)',
        }}
      >
        <Logo name={appName} tone="light" className="text-lg" />
        <div className="grid gap-8">
          <p className="max-w-md font-display text-display font-semibold leading-tight tracking-tight">Every customer conversation, in one calm place.</p>
          <SignInIllustration decorative className="max-w-sm" />
          <ul className="grid max-w-md gap-3 text-sm text-ink-muted">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink-hover text-primary-bright">
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-ink-muted">Sign in with the account your admin made for you.</p>
      </section>
      <div className="flex min-w-0 flex-col items-center justify-center gap-6 px-4 py-10 sm:px-8">
        <Logo name={appName} className="lg:hidden" />
        {children}
      </div>
    </main>
  );
}
