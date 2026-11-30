'use client';

import { FIRST_STEPS, type FirstStep } from '@wbm/shared';
import { CheckCircle2, Circle, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useFirstSteps } from '@/lib/overview';
import { cn } from '@/lib/utils';

const STEP: Record<FirstStep, { title: string; text: string; href: string }> = {
  numberConnected: { title: 'Connect a WhatsApp number', text: 'The number your company sends from.', href: '/numbers/connect' },
  templateApproved: { title: 'Get a template approved', text: 'Meta approves each message you start a chat with.', href: '/templates/new' },
  contactsAdded: { title: 'Add your contacts', text: 'Import a list, or add people one by one.', href: '/contacts/import' },
  campaignSent: { title: 'Send your first campaign', text: 'One approved template to the contacts you choose.', href: '/campaigns/new' },
  teamInvited: { title: 'Invite your team', text: 'Agents and managers with their own sign-in.', href: '/settings/team' },
  chatReplied: { title: 'Reply in live chat', text: 'Answer a customer from the shared inbox.', href: '/inbox' },
};

const hiddenKey = (userId: string) => `wbm-first-steps-hidden-${userId}`;

/**
 * The setup guide on the home page (feature 012, T080, data-model §5): each step with its status and a
 * link; an admin can hide it (remembered in this browser), and it is gone once every step is done.
 */
export function FirstSteps({ userId }: { userId: string }) {
  const steps = useFirstSteps(true);
  // Read on the first render (the guide only renders in the browser, after the numbers), so it never
  // shows for a moment and then hides.
  const [hidden, setHidden] = useState(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem(hiddenKey(userId)) === '1';
    } catch {
      return false;
    }
  });

  if (hidden || !steps.data || steps.data.done) return null;
  const done = FIRST_STEPS.filter((step) => steps.data[step]).length;
  const hide = () => {
    try {
      window.localStorage.setItem(hiddenKey(userId), '1');
    } catch {
      // Private windows may refuse storage; the guide still hides for now.
    }
    setHidden(true);
  };

  return (
    <section aria-labelledby="first-steps" className="relative grid gap-4 overflow-hidden rounded-xl border bg-card p-5 shadow-soft" data-testid="first-steps">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary-soft" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 id="first-steps" className="font-display text-h3 font-semibold">
            Get set up
          </h2>
          <p className="text-sm text-muted-foreground">
            {done} of {FIRST_STEPS.length} done. Each step opens the page where you do it.
          </p>
        </div>
        <Button variant="ghost" size="icon" onClick={hide} aria-label="Hide the setup guide">
          <X className="h-4 w-4" aria-hidden />
        </Button>
      </div>
      <div className="relative h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Setup" aria-valuemin={0} aria-valuemax={FIRST_STEPS.length} aria-valuenow={done}>
        <div className="h-full rounded-full bg-gradient-to-r from-primary to-primary-bright transition-[width] duration-500" style={{ width: `${(done / FIRST_STEPS.length) * 100}%` }} />
      </div>
      <ol className="relative grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {FIRST_STEPS.map((step) => {
          const complete = steps.data[step];
          const Icon = complete ? CheckCircle2 : Circle;
          return (
            <li key={step}>
              <Link
                href={STEP[step].href}
                className={cn(
                  'flex min-h-11 items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-accent',
                  complete && 'border-transparent bg-success-soft/60',
                )}
                data-step={step}
                data-done={complete || undefined}
              >
                <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', complete ? 'text-success' : 'text-muted-foreground')} aria-hidden />
                <span className="grid gap-0.5">
                  <span className={cn('text-sm font-medium', complete && 'text-muted-foreground line-through decoration-1')}>{STEP[step].title}</span>
                  <span className="text-xs text-muted-foreground">{complete ? 'Done' : STEP[step].text}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
