import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Original illustrations of the Lagoon & Ink identity (feature 012, research R8, constitution Principle II):
 * soft shapes, cards, chat bubbles, drawn for this platform. Colours come from the tokens through Tailwind's
 * fill/stroke classes, so they follow any token change. Each one is an image with a title for screen
 * readers, or hidden when it only decorates; it floats gently (4 px) unless reduced motion is asked for.
 */
export interface IllustrationProps {
  /** Spoken by screen readers; leave out with `decorative`. */
  title?: string;
  decorative?: boolean;
  className?: string;
}

function Frame({ title, decorative, className, children }: IllustrationProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 240 180"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      className={cn('h-auto w-full max-w-60 motion-safe:animate-float', className)}
      data-illustration
    >
      {!decorative && title ? <title>{title}</title> : null}
      {children}
    </svg>
  );
}

/** The soft lagoon disc behind every illustration. */
function Backdrop() {
  return (
    <>
      <ellipse cx="120" cy="96" rx="92" ry="72" className="fill-primary-soft" />
      <circle cx="206" cy="38" r="7" className="fill-coral" opacity="0.85" />
      <circle cx="34" cy="132" r="5" className="fill-ai" opacity="0.7" />
    </>
  );
}

export function EmptyIllustration({ title = 'Nothing here yet', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <rect x="62" y="58" width="104" height="70" rx="12" className="fill-card stroke-border" strokeWidth="2" transform="rotate(-6 114 93)" />
      <rect x="74" y="50" width="104" height="70" rx="12" className="fill-card stroke-border" strokeWidth="2" />
      <rect x="88" y="66" width="52" height="8" rx="4" className="fill-muted" />
      <rect x="88" y="82" width="74" height="8" rx="4" className="fill-muted" />
      <rect x="88" y="98" width="38" height="8" rx="4" className="fill-muted" />
      <circle cx="176" cy="122" r="18" className="fill-primary" />
      <path d="M176 113v18M167 122h18" className="stroke-primary-foreground" strokeWidth="3.5" strokeLinecap="round" />
    </Frame>
  );
}

export function NothingFoundIllustration({ title = 'Nothing matches', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <rect x="58" y="44" width="110" height="88" rx="12" className="fill-card stroke-border" strokeWidth="2" />
      <rect x="72" y="60" width="60" height="8" rx="4" className="fill-muted" />
      <rect x="72" y="76" width="80" height="8" rx="4" className="fill-muted" />
      <rect x="72" y="92" width="48" height="8" rx="4" className="fill-muted" />
      <circle cx="160" cy="110" r="24" className="fill-card stroke-coral" strokeWidth="6" />
      <path d="M177 127l17 17" className="stroke-coral" strokeWidth="8" strokeLinecap="round" />
      <path d="M152 104l16 12M168 104l-16 12" className="stroke-coral-soft-foreground" strokeWidth="3" strokeLinecap="round" />
    </Frame>
  );
}

export function NotFoundIllustration({ title = 'Page not found', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <path d="M44 142c30-10 46-36 78-34s46 22 76 14" className="stroke-border" strokeWidth="6" strokeLinecap="round" strokeDasharray="2 12" fill="none" />
      <rect x="112" y="38" width="8" height="84" rx="4" className="fill-ink" />
      <path d="M120 44h46l12 12-12 12h-46z" className="fill-primary" />
      <path d="M112 74H70l-12 12 12 12h42z" className="fill-coral" />
      <path d="M134 52h20M80 86h22" className="stroke-primary-foreground" strokeWidth="4" strokeLinecap="round" />
    </Frame>
  );
}

export function NoAccessIllustration({ title = 'No access', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <rect x="64" y="48" width="112" height="84" rx="14" className="fill-card stroke-border" strokeWidth="2" />
      <path d="M104 92v-12a16 16 0 0 1 32 0v12" className="stroke-ink" strokeWidth="7" fill="none" strokeLinecap="round" />
      <rect x="94" y="88" width="52" height="38" rx="8" className="fill-ai" />
      <circle cx="120" cy="104" r="5" className="fill-ai-foreground" />
      <rect x="118" y="106" width="4" height="10" rx="2" className="fill-ai-foreground" />
    </Frame>
  );
}

export function OfflineIllustration({ title = 'You are offline', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <path d="M82 124h80a26 26 0 0 0 2-52 34 34 0 0 0-64-6 24 24 0 0 0-18 58z" className="fill-card stroke-border" strokeWidth="2.5" />
      <path d="M100 110c10-10 30-10 40 0M110 98c5-5 15-5 20 0" className="stroke-muted-foreground" strokeWidth="4" strokeLinecap="round" fill="none" />
      <circle cx="120" cy="118" r="4" className="fill-muted-foreground" />
      <path d="M80 60l84 72" className="stroke-coral" strokeWidth="6" strokeLinecap="round" />
    </Frame>
  );
}

export function ErrorIllustration({ title = 'Something went wrong', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <path d="M70 52h100a14 14 0 0 1 14 14v42a14 14 0 0 1-14 14h-58l-26 20v-20H70a14 14 0 0 1-14-14V66a14 14 0 0 1 14-14z" className="fill-card stroke-border" strokeWidth="2.5" />
      <circle cx="120" cy="86" r="22" className="fill-coral" />
      <rect x="117" y="72" width="6" height="18" rx="3" className="fill-card" />
      <circle cx="120" cy="98" r="3.5" className="fill-card" />
    </Frame>
  );
}
