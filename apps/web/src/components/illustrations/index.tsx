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

/** A small tick, drawn on a coloured disc. */
function Tick({ cx, cy, className }: { cx: number; cy: number; className: string }) {
  return <path d={`M${cx - 8} ${cy}l6 6 11-12`} className={className} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />;
}

/** Live chat: a customer's question, our reply and someone typing. */
export function ChatsIllustration({ title = 'Chats with customers', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <circle cx="40" cy="64" r="11" className="fill-coral" />
      <path d="M58 48h84a14 14 0 0 1 14 14v12a14 14 0 0 1-14 14H70l-12 10V62a14 14 0 0 1 0-14z" className="fill-card stroke-border" strokeWidth="2" />
      <rect x="70" y="60" width="62" height="7" rx="3.5" className="fill-muted" />
      <rect x="70" y="72" width="40" height="6" rx="3" className="fill-muted" />
      <path d="M100 100h84a14 14 0 0 1 14 14v26l-12-8h-86a14 14 0 0 1-14-14v-4a14 14 0 0 1 14-14z" className="fill-primary" />
      <rect x="100" y="110" width="66" height="7" rx="3.5" className="fill-primary-foreground" opacity="0.85" />
      <rect x="100" y="122" width="42" height="6" rx="3" className="fill-primary-foreground" opacity="0.6" />
      <rect x="50" y="138" width="48" height="22" rx="11" className="fill-card stroke-border" strokeWidth="2" />
      <circle cx="64" cy="149" r="3" className="fill-muted-foreground" />
      <circle cx="74" cy="149" r="3" className="fill-muted-foreground" opacity="0.7" />
      <circle cx="84" cy="149" r="3" className="fill-muted-foreground" opacity="0.45" />
    </Frame>
  );
}

/** Campaigns: one message fanning out to many customers, each one ticked. */
export function CampaignsIllustration({ title = 'A message going out to many customers', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <path d="M124 88c22-8 40-24 58-34M124 96c24 0 46 2 66 0M124 104c20 10 38 22 56 34" className="stroke-primary" strokeWidth="2.5" strokeDasharray="2 8" strokeLinecap="round" fill="none" />
      <rect x="44" y="60" width="84" height="66" rx="14" className="fill-card stroke-border" strokeWidth="2" />
      <rect x="58" y="74" width="46" height="7" rx="3.5" className="fill-muted" />
      <rect x="58" y="86" width="34" height="6" rx="3" className="fill-muted" />
      <circle cx="108" cy="108" r="14" className="fill-primary" />
      <path d="M101 108l15-7-5 15-3-6z" className="fill-primary-foreground" />
      <circle cx="186" cy="52" r="13" className="fill-coral" />
      <Tick cx={186} cy={52} className="stroke-card" />
      <circle cx="196" cy="96" r="13" className="fill-ai" />
      <Tick cx={196} cy={96} className="stroke-ai-foreground" />
      <circle cx="184" cy="140" r="13" className="fill-primary-bright" />
      <Tick cx={184} cy={140} className="stroke-ink" />
    </Frame>
  );
}

/** Contacts: a contact card with its avatar and a tag, another behind it. */
export function ContactsIllustration({ title = 'Your contacts', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <rect x="58" y="50" width="122" height="80" rx="14" className="fill-muted" transform="rotate(-6 119 90)" />
      <rect x="64" y="54" width="122" height="80" rx="14" className="fill-card stroke-border" strokeWidth="2" />
      <circle cx="98" cy="88" r="18" className="fill-primary-soft" />
      <circle cx="98" cy="82" r="7" className="fill-primary" />
      <path d="M85 101a13 11 0 0 1 26 0z" className="fill-primary" />
      <rect x="126" y="74" width="46" height="8" rx="4" className="fill-muted" />
      <rect x="126" y="89" width="34" height="7" rx="3.5" className="fill-muted" />
      <rect x="126" y="104" width="32" height="12" rx="6" className="fill-coral" />
      <circle cx="184" cy="130" r="15" className="fill-primary" />
      <path d="M184 122v16M176 130h16" className="stroke-primary-foreground" strokeWidth="3.5" strokeLinecap="round" />
    </Frame>
  );
}

/** Templates: a message with a picture, text and a button, approved. */
export function TemplatesIllustration({ title = 'Message templates', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <rect x="70" y="34" width="100" height="116" rx="14" className="fill-card stroke-border" strokeWidth="2" />
      <rect x="82" y="46" width="76" height="34" rx="8" className="fill-primary-soft" />
      <circle cx="96" cy="58" r="5" className="fill-coral" />
      <path d="M84 78l20-14 12 8 10-6 30 12" className="stroke-primary" strokeWidth="3" strokeLinejoin="round" fill="none" />
      <rect x="82" y="90" width="70" height="7" rx="3.5" className="fill-muted" />
      <rect x="82" y="102" width="50" height="7" rx="3.5" className="fill-muted" />
      <rect x="82" y="120" width="76" height="18" rx="9" className="fill-primary" />
      <rect x="104" y="127" width="32" height="4" rx="2" className="fill-primary-foreground" opacity="0.9" />
      <circle cx="170" cy="40" r="15" className="fill-ai" />
      <Tick cx={170} cy={40} className="stroke-ai-foreground" />
    </Frame>
  );
}

/** Flows: a start, a question that branches and two answers. */
export function FlowsIllustration({ title = 'A chatbot flow', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <path d="M78 66v20h42v12M138 116h26V98M102 116H74v20" className="stroke-muted-foreground" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="46" y="38" width="64" height="28" rx="10" className="fill-primary" />
      <rect x="58" y="49" width="40" height="6" rx="3" className="fill-primary-foreground" opacity="0.9" />
      <path d="M120 98l18 18-18 18-18-18z" className="fill-ai" />
      <circle cx="120" cy="116" r="4" className="fill-ai-foreground" />
      <rect x="140" y="70" width="64" height="28" rx="10" className="fill-card stroke-border" strokeWidth="2" />
      <rect x="152" y="81" width="38" height="6" rx="3" className="fill-muted" />
      <rect x="42" y="136" width="64" height="28" rx="10" className="fill-card stroke-border" strokeWidth="2" />
      <rect x="54" y="147" width="30" height="6" rx="3" className="fill-muted" />
      <circle cx="96" cy="150" r="5" className="fill-coral" />
    </Frame>
  );
}

/** AI agents: a friendly assistant with a reply on its way. */
export function AiAgentsIllustration({ title = 'An AI agent', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <path d="M120 56V42" className="stroke-muted-foreground" strokeWidth="3" strokeLinecap="round" />
      <circle cx="120" cy="38" r="6" className="fill-ai" />
      <rect x="76" y="56" width="88" height="68" rx="22" className="fill-card stroke-border" strokeWidth="2" />
      <rect x="88" y="72" width="64" height="32" rx="16" className="fill-ink" />
      <circle cx="108" cy="88" r="5" className="fill-primary-bright" />
      <circle cx="132" cy="88" r="5" className="fill-primary-bright" />
      <path d="M178 46l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" className="fill-coral" />
      <path d="M56 100l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" className="fill-ai" />
      <rect x="146" y="112" width="54" height="28" rx="14" className="fill-primary" />
      <circle cx="162" cy="126" r="3" className="fill-primary-foreground" />
      <circle cx="173" cy="126" r="3" className="fill-primary-foreground" opacity="0.75" />
      <circle cx="184" cy="126" r="3" className="fill-primary-foreground" opacity="0.5" />
    </Frame>
  );
}

/** Payments: a card and a paid tick. */
export function PaymentsIllustration({ title = 'Payments', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <circle cx="190" cy="70" r="12" className="fill-primary-bright stroke-primary" strokeWidth="2" />
      <rect x="48" y="56" width="124" height="78" rx="14" className="fill-ink" />
      <rect x="48" y="72" width="124" height="14" className="fill-ink-foreground" opacity="0.14" />
      <rect x="62" y="100" width="24" height="18" rx="4" className="fill-coral" />
      <rect x="94" y="106" width="58" height="6" rx="3" className="fill-ink-foreground" opacity="0.5" />
      <circle cx="172" cy="130" r="22" className="fill-primary" />
      <Tick cx={172} cy={130} className="stroke-primary-foreground" />
    </Frame>
  );
}

/** Ads: an ad on a phone, tapped, with the target it reaches. */
export function AdsIllustration({ title = 'Ads that start chats', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <circle cx="58" cy="66" r="20" className="fill-card stroke-coral" strokeWidth="4" />
      <circle cx="58" cy="66" r="8" className="fill-coral" />
      <rect x="88" y="28" width="70" height="128" rx="14" className="fill-card stroke-border" strokeWidth="2" />
      <rect x="96" y="42" width="54" height="94" rx="7" className="fill-muted" />
      <rect x="102" y="50" width="42" height="30" rx="5" className="fill-coral" />
      <rect x="102" y="86" width="36" height="6" rx="3" className="fill-card" />
      <rect x="102" y="104" width="42" height="15" rx="7.5" className="fill-primary" />
      <circle cx="140" cy="112" r="14" className="stroke-ai" strokeWidth="2.5" fill="none" opacity="0.7" />
      <path d="M140 112l16 40 6-15 15-6z" className="fill-ink" />
    </Frame>
  );
}

/** Reports: bars that grow and a line that rises. */
export function ReportsIllustration({ title = 'Reports', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <rect x="48" y="38" width="144" height="104" rx="14" className="fill-card stroke-border" strokeWidth="2" />
      <rect x="64" y="126" width="112" height="2" rx="1" className="fill-border" />
      <rect x="72" y="100" width="16" height="26" rx="4" className="fill-primary" opacity="0.55" />
      <rect x="98" y="88" width="16" height="38" rx="4" className="fill-primary" opacity="0.7" />
      <rect x="124" y="94" width="16" height="32" rx="4" className="fill-primary" opacity="0.85" />
      <rect x="150" y="70" width="16" height="56" rx="4" className="fill-primary" />
      <path d="M80 84l26-14 26 6 26-22" className="stroke-coral" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="158" cy="54" r="5" className="fill-coral" />
    </Frame>
  );
}

/** The key moment of connecting a number: a phone with its signal and a tick. */
export function NumberConnectedIllustration({ title = 'Your number is connected', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <rect x="68" y="32" width="66" height="120" rx="14" className="fill-card stroke-border" strokeWidth="2" />
      <rect x="93" y="40" width="16" height="4" rx="2" className="fill-muted" />
      <rect x="78" y="58" width="40" height="20" rx="9" className="fill-primary-soft" />
      <rect x="86" y="86" width="38" height="20" rx="9" className="fill-primary" />
      <rect x="78" y="114" width="30" height="16" rx="8" className="fill-primary-soft" />
      <path d="M146 76a22 22 0 0 1 0 30M156 66a36 36 0 0 1 0 50" className="stroke-primary" strokeWidth="4" strokeLinecap="round" fill="none" />
      <circle cx="176" cy="128" r="21" className="fill-primary" />
      <Tick cx={176} cy={128} className="stroke-primary-foreground" />
    </Frame>
  );
}

/** The key moment of sending the first campaign: a paper plane on its way, with confetti. */
export function CampaignSentIllustration({ title = 'Your campaign is on its way', ...props }: IllustrationProps) {
  return (
    <Frame title={title} {...props}>
      <Backdrop />
      <path d="M26 154c22-6 30-28 52-36" className="stroke-primary" strokeWidth="2.5" strokeDasharray="2 8" strokeLinecap="round" fill="none" />
      <path d="M58 104L188 48l-64 72z" className="fill-card stroke-border" strokeWidth="2" strokeLinejoin="round" />
      <path d="M124 120l64-72-38 106z" className="fill-primary" />
      <path d="M124 120l-4 30 18-12z" className="fill-primary-bright" />
      <rect x="196" y="88" width="8" height="8" rx="2" className="fill-coral" transform="rotate(20 200 92)" />
      <rect x="170" y="130" width="7" height="7" rx="2" className="fill-ai" transform="rotate(-15 173 133)" />
      <rect x="84" y="56" width="7" height="7" rx="2" className="fill-primary-bright" transform="rotate(35 87 59)" />
      <circle cx="62" cy="76" r="4" className="fill-coral" />
      <circle cx="206" cy="124" r="3.5" className="fill-primary" />
    </Frame>
  );
}

/** The pictures a screen can ask for by name (EmptyState `art`, key moments); loaded with this module. */
export const SCREEN_ART = {
  chats: ChatsIllustration,
  campaigns: CampaignsIllustration,
  contacts: ContactsIllustration,
  templates: TemplatesIllustration,
  flows: FlowsIllustration,
  ai: AiAgentsIllustration,
  payments: PaymentsIllustration,
  ads: AdsIllustration,
  reports: ReportsIllustration,
  'number-connected': NumberConnectedIllustration,
  'campaign-sent': CampaignSentIllustration,
} as const;
export type ScreenArt = keyof typeof SCREEN_ART;

/**
 * The sign-in panel's picture (feature 012, T053): a phone-sized chat card with replies, a broadcast fanning
 * out to three contacts and a rising results line, on the ink panel. Drawn for this platform.
 */
export function SignInIllustration({ title = 'Messages going out to customers and replies coming back', decorative, className }: IllustrationProps) {
  return (
    <svg
      viewBox="0 0 360 260"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      className={cn('h-auto w-full max-w-md motion-safe:animate-float', className)}
      data-illustration
    >
      {!decorative && title ? <title>{title}</title> : null}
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
