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

/**
 * The sign-in panel's picture (feature 012, T053): a phone-sized chat card with replies, a broadcast fanning
 * out to three contacts and a rising results line, on the ink panel. Drawn for this platform.
 */
export function SignInIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 260" aria-hidden className={cn('h-auto w-full max-w-md motion-safe:animate-float', className)} data-illustration>
      {/* Broadcast waves */}
      <path d="M64 196c24-36 64-56 112-56" className="stroke-primary-bright" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeDasharray="2 8" opacity="0.7" />
      <path d="M64 196c30-14 70-18 112-12" className="stroke-ai" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeDasharray="2 8" opacity="0.6" />
      <circle cx="58" cy="200" r="16" className="fill-primary-bright" />
      <path d="M51 200h14M58 193v14" className="stroke-ink" strokeWidth="3" strokeLinecap="round" />
      {/* Contacts receiving it */}
      <circle cx="186" cy="138" r="11" className="fill-coral" />
      <circle cx="190" cy="184" r="11" className="fill-ai" />
      <circle cx="150" cy="226" r="11" className="fill-ink-foreground" opacity="0.85" />
      {/* The chat card */}
      <rect x="196" y="22" width="140" height="180" rx="22" className="fill-ink-hover stroke-ink-foreground" strokeOpacity="0.18" strokeWidth="1.5" />
      <rect x="212" y="42" width="78" height="26" rx="13" className="fill-ink-foreground" opacity="0.92" />
      <rect x="222" y="51" width="50" height="8" rx="4" className="fill-ink" opacity="0.5" />
      <rect x="236" y="80" width="86" height="34" rx="14" className="fill-primary-bright" />
      <rect x="248" y="90" width="56" height="7" rx="3.5" className="fill-ink" opacity="0.55" />
      <rect x="248" y="101" width="36" height="6" rx="3" className="fill-ink" opacity="0.35" />
      <rect x="212" y="126" width="92" height="26" rx="13" className="fill-ink-foreground" opacity="0.92" />
      <rect x="222" y="135" width="60" height="8" rx="4" className="fill-ink" opacity="0.5" />
      <rect x="212" y="166" width="108" height="22" rx="11" className="fill-ink" opacity="0.6" />
      <circle cx="308" cy="177" r="7" className="fill-primary-bright" />
      {/* Results line */}
      <path d="M24 92l34-18 30 10 34-30 30 8" className="stroke-coral" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="152" cy="62" r="5" className="fill-coral" />
      <rect x="24" y="100" width="128" height="1.5" className="fill-ink-foreground" opacity="0.2" />
    </svg>
  );
}
