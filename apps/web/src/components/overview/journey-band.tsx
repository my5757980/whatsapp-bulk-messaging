'use client';

import { Check, CheckCheck, Reply, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useId, useRef } from 'react';
import { formatNumber } from '@/lib/format';
import { useGsapMoment } from '@/lib/motion/gsap';
import { journeyStages, ribbonPath, type JourneyStage, type Overview } from '@/lib/overview';
import { cn } from '@/lib/utils';

/** Each stage's tick and colour: sent lagoon, delivered slate, read the read-receipt blue, replied marigold. */
const LOOK: Record<JourneyStage['key'], { icon: LucideIcon; tone: string; stop: string }> = {
  sent: { icon: Check, tone: 'text-primary', stop: 'var(--chart-1)' },
  delivered: { icon: CheckCheck, tone: 'text-muted-foreground', stop: 'var(--chart-5)' },
  read: { icon: CheckCheck, tone: 'text-read', stop: 'var(--chart-2)' },
  replied: { icon: Reply, tone: 'text-marigold-soft-foreground', stop: 'var(--chart-3)' },
};

/** The band draws itself once per browser session; coming back to the home page shows it at once. */
const PLAYED = 'wbm-home-band';

function shareText(stage: JourneyStage, sent: number): string {
  if (stage.key === 'sent') return sent > 0 ? 'every campaign message' : 'nothing sent yet';
  return `${Math.round(stage.share * 100)}% of sent`;
}

/**
 * The home page's hero (feature 013, US3, DESIGN.md "Layout"): the journey of the period's campaign
 * messages — sent, delivered, read, replied — with their share of what was sent, a ribbon that narrows from
 * stage to stage, and the failed count. Each stage opens the reports page. One orchestrated moment: the
 * ribbon draws, the numbers count up and the ticks land, once per session, never with reduced motion.
 */
export function JourneyBand({ messages, rangeWords }: { messages: NonNullable<Overview['messages']>; rangeWords: string }) {
  const root = useRef<HTMLElement>(null);
  // SVG references (`url(#…)`) need plain characters; React's ids carry punctuation.
  const id = `band${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const stages = journeyStages(messages.totals);
  const sent = messages.totals.sent;
  const failed = messages.totals.failed;

  useGsapMoment(
    root,
    (gsap, scope) => {
      try {
        if (window.sessionStorage.getItem(PLAYED)) return;
        window.sessionStorage.setItem(PLAYED, '1');
      } catch {
        // Private windows may refuse storage; the band then simply plays.
      }
      const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });
      timeline.from(scope.querySelector('[data-ribbon-clip]'), { attr: { width: 0 }, duration: 1, ease: 'power2.inOut' }, 0);
      scope.querySelectorAll<HTMLElement>('[data-count]').forEach((node, index) => {
        const target = Number(node.dataset.count);
        const counter = { value: 0 };
        timeline.to(counter, { value: target, duration: 0.9, onUpdate: () => (node.textContent = formatNumber(Math.round(counter.value))) }, 0.08 * index);
      });
      timeline.from(scope.querySelectorAll('[data-tick]'), { scale: 0.4, autoAlpha: 0, duration: 0.4, stagger: 0.12, ease: 'back.out(2.2)' }, 0.25);
    },
    [],
  );

  return (
    <section ref={root} aria-labelledby={`${id}-title`} data-testid="journey-band" className="grid gap-5 overflow-hidden rounded-2xl bg-mist p-5 text-mist-foreground sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={`${id}-title`} className="font-display text-h2 font-semibold text-foreground">
          Your campaign messages {rangeWords}
        </h2>
        {failed > 0 ? (
          <p className="text-sm">
            <span aria-hidden className="mr-1.5 inline-block h-2 w-2 rounded-full bg-destructive align-middle" />
            {formatNumber(failed)} could not be delivered
          </p>
        ) : null}
      </div>

      <ol className="grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4">
        {stages.map((stage) => {
          const look = LOOK[stage.key];
          const Icon = look.icon;
          return (
            <li key={stage.key} className="min-w-0">
              <Link
                href="/reports"
                data-testid={`stage-${stage.key}`}
                className="group/stage -m-2 grid gap-1 rounded-xl p-2 transition-colors duration-(--dur-fast) hover:bg-card/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex items-center gap-1.5 text-sm font-medium text-mist-foreground">
                  {stage.label}
                  <span data-tick className={cn('inline-flex', look.tone)}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                </span>
                <span data-count={stage.value} data-numeric className="font-display text-[clamp(1.75rem,1.2rem+1.6vw,2.625rem)] font-semibold leading-none tracking-tight text-foreground">
                  {formatNumber(stage.value)}
                </span>
                <span className="text-xs text-mist-foreground">{shareText(stage, sent)}</span>
              </Link>
            </li>
          );
        })}
      </ol>

      {/* The ribbon narrows from stage to stage; the numbers above carry the data, so it is decoration for
          assistive technology. */}
      <svg aria-hidden viewBox="0 0 400 40" preserveAspectRatio="none" className="h-10 w-full sm:h-12">
        <defs>
          <linearGradient id={`${id}-ribbon`} x1="0" x2="1" y1="0" y2="0">
            {stages.map((stage, i) => (
              <stop key={stage.key} offset={`${(i + 0.5) * 25}%`} style={{ stopColor: LOOK[stage.key].stop }} />
            ))}
          </linearGradient>
          <clipPath id={`${id}-clip`}>
            <rect data-ribbon-clip x="0" y="0" width="400" height="40" />
          </clipPath>
        </defs>
        <path d={ribbonPath(stages.map((s) => s.share))} fill={`url(#${id}-ribbon)`} fillOpacity={0.55} clipPath={`url(#${id}-clip)`} />
      </svg>
    </section>
  );
}
