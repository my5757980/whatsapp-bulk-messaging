'use client';

import { FIRST_STEPS, type FirstStep } from '@wbm/shared';
import { ArrowRight, CheckCircle2, Circle, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useFirstSteps } from '@/lib/overview';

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

  const remaining = FIRST_STEPS.filter((step) => !steps.data[step]);
  const finished = FIRST_STEPS.filter((step) => steps.data[step]);

  // Feature 013 (DESIGN.md "Layout"): what is left comes first, as full rows; what is done folds into
  // small chips, so the guide gets shorter as the admin goes. Every step stays a link to its page.
  return (
    <section aria-labelledby="first-steps" className="grid gap-4 rounded-xl border bg-card p-5 shadow-soft" data-testid="first-steps">
      <div className="flex items-start justify-between gap-3">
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
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Setup" aria-valuemin={0} aria-valuemax={FIRST_STEPS.length} aria-valuenow={done}>
        <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${(done / FIRST_STEPS.length) * 100}%` }} />
      </div>
      {remaining.length > 0 ? (
        <ol className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {remaining.map((step) => (
            <li key={step}>
              <Link
                href={STEP[step].href}
                className="group/step flex min-h-11 items-start gap-3 rounded-lg border p-3 transition-[background-color,border-color] duration-(--dur-fast) hover:border-primary/40 hover:bg-mist/50"
                data-step={step}
              >
                <Circle className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="text-sm font-medium">{STEP[step].title}</span>
                  <span className="text-xs text-muted-foreground">{STEP[step].text}</span>
                </span>
                <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-[translate,color] duration-(--dur-fast) group-hover/step:translate-x-0.5 group-hover/step:text-primary" aria-hidden />
              </Link>
            </li>
          ))}
        </ol>
      ) : null}
      {finished.length > 0 ? (
        <ul aria-label="Done" className="flex flex-wrap gap-2">
          {finished.map((step) => (
            <li key={step}>
              <Link
                href={STEP[step].href}
                className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-xs font-medium text-success-soft-foreground transition-colors duration-(--dur-fast) hover:bg-success-soft/70 max-lg:min-h-11"
                data-step={step}
                data-done
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                {STEP[step].title}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
