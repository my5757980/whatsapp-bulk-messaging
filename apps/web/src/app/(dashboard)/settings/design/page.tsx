'use client';

import { Megaphone, MessagesSquare, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { LogoMark } from '@/components/brand/logo';
import {
  EmptyIllustration,
  ErrorIllustration,
  NoAccessIllustration,
  NotFoundIllustration,
  NothingFoundIllustration,
  OfflineIllustration,
} from '@/components/illustrations';
import { Reveal } from '@/components/motion/reveal';
import { StaggerItem } from '@/components/motion/stagger';
import { RequirePermission } from '@/components/require-permission';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/ui/stat-card';
import { StatusBadge } from '@/components/ui/status-badge';
import { STATUS, type StatusDomain } from '@/lib/design/status';

/** The Relay colour tokens (DESIGN.md "Colour"), in pairs of surface and the text that sits on it. */
const SWATCHES: Array<{ name: string; surface: string; text: string; use: string }> = [
  { name: 'Harbor ink', surface: 'bg-ink', text: 'text-ink-foreground', use: 'The menu, tooltips, the scrim behind dialogs' },
  { name: 'Lagoon', surface: 'bg-primary', text: 'text-primary-foreground', use: 'Main actions, the active place, links' },
  { name: 'Mist', surface: 'bg-mist', text: 'text-mist-foreground', use: 'The home band, sign-in, moments and empty states' },
  { name: 'Marigold', surface: 'bg-marigold', text: 'text-marigold-foreground', use: 'Someone is waiting on a person: unread chats, waiting customers' },
  { name: 'Read blue', surface: 'bg-read', text: 'text-read-foreground', use: 'Read receipts, "read" in charts, information' },
  { name: 'Primary soft', surface: 'bg-primary-soft', text: 'text-primary-soft-foreground', use: 'Selected rows, our chat bubbles' },
  { name: 'Coral', surface: 'bg-coral', text: 'text-foreground', use: 'Accents in pictures only' },
  { name: 'AI', surface: 'bg-ai', text: 'text-ai-foreground', use: 'Everything the AI agent or assistant does' },
  { name: 'Success', surface: 'bg-success-soft', text: 'text-success-soft-foreground', use: 'Delivered, paid, opted in' },
  { name: 'Warning', surface: 'bg-warning-soft', text: 'text-warning-text', use: 'Waiting, paused, needs a look' },
  { name: 'Danger', surface: 'bg-danger-soft', text: 'text-danger-soft-foreground', use: 'Failed, opted out, deleting' },
  { name: 'Info', surface: 'bg-info-soft', text: 'text-info-soft-foreground', use: 'Scheduled, sent, neutral news' },
  { name: 'Muted', surface: 'bg-muted', text: 'text-muted-foreground', use: 'Quiet surfaces and secondary text' },
];

/** A few domains of the one status language. */
const STATUS_SAMPLES: StatusDomain[] = ['message', 'campaign', 'chat', 'template', 'payment'];

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <Reveal>
      <section className="grid gap-4 rounded-xl border bg-card p-5 shadow-soft">
        <div>
          <h2 className="font-display text-h3 font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {children}
      </section>
    </Reveal>
  );
}

/**
 * The design guide (feature 012, T054, contracts/design-guide.md): the identity as the app draws it, for
 * admins who add screens or check one. Everything here is the live component, not a picture of it.
 */
function DesignGuide() {
  return (
    <div className="grid gap-6">
      <div className="flex items-center gap-3">
        <LogoMark className="h-10 w-10" />
        <div>
          <h2 className="font-display text-h2 font-semibold tracking-tight">Design guide</h2>
          <p className="text-sm text-muted-foreground">Relay: the colours, type, parts and motion every screen is built from (DESIGN.md).</p>
        </div>
      </div>

      <Section title="Colours" description="Tokens only: a screen never picks its own colour. Each pair passes the contrast checks.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {SWATCHES.map((swatch, i) => (
            <StaggerItem key={swatch.name} index={i} className="grid gap-2">
                <span className={`flex h-16 items-end rounded-lg p-3 text-sm font-semibold ${swatch.surface} ${swatch.text}`}>{swatch.name}</span>
                <span className="text-xs text-muted-foreground">{swatch.use}</span>
            </StaggerItem>
          ))}
        </div>
      </Section>

      <Section title="Type" description="Bricolage Grotesque for titles and the numbers that matter; Atkinson Hyperlegible Next for everything you read and type, so phone numbers, codes and names stay unambiguous.">
        <div className="grid gap-2">
          <p className="font-display text-display font-semibold tracking-tight">Display, for the big moments</p>
          <p className="font-display text-h1 font-semibold tracking-tight">Page title</p>
          <p className="font-display text-h2 font-semibold">Section title</p>
          <p className="font-display text-h3 font-semibold">Card title</p>
          <p className="text-sm">Body text: short sentences in plain words, at least 16 px in fields on phones.</p>
          <p className="text-xs text-muted-foreground">Small print and hints.</p>
        </div>
      </Section>

      <Section title="Parts" description="Buttons, fields and badges keep one look on every screen, and every touch target is at least 44 px on phones.">
        <div className="flex flex-wrap gap-2">
          <Button>Main action</Button>
          <Button variant="outline">Second action</Button>
          <Button variant="secondary">Quiet action</Button>
          <Button variant="ai">Ask the AI</Button>
          <Button variant="destructive">Delete</Button>
          <Button variant="link">A link</Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input aria-label="Sample field" placeholder="A field" />
          <NativeSelect aria-label="Sample choice" defaultValue="">
            <option value="">A choice</option>
          </NativeSelect>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['default', 'secondary', 'success', 'warning', 'destructive', 'info', 'ai', 'outline'] as const).map((variant) => (
            <Badge key={variant} variant={variant}>
              {variant}
            </Badge>
          ))}
        </div>
      </Section>

      <Section title="Statuses" description="One status language: the same tone and label wherever a status appears, with a dot so colour is never the only sign.">
        <div className="grid gap-3">
          {STATUS_SAMPLES.map((domain) => (
            <div key={domain} className="grid gap-2 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center">
              <span className="text-xs font-semibold text-muted-foreground">{domain.charAt(0).toUpperCase() + domain.slice(1)}</span>
              <div className="flex flex-wrap gap-2">
                {Object.keys(STATUS[domain]).map((value) => (
                  <StatusBadge key={value} domain={domain} value={value} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Numbers and loading" description="Summary numbers count up once when first seen; loading shows the shape of what is coming.">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Messages sent" value={12480} icon={Megaphone} trend={12} />
          <StatCard label="Open chats" value={36} icon={MessagesSquare} />
          <StatCard label="Contacts" value={8215} icon={Users} trend={-3} />
        </div>
        <div className="grid gap-2 rounded-lg border p-4" aria-hidden>
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </Section>

      <Section title="Pictures" description="Drawn for this platform from the same tokens; they float gently unless the device asks for less motion.">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
          <EmptyIllustration title="Empty" />
          <NothingFoundIllustration title="Nothing found" />
          <ErrorIllustration title="Error" />
          <NoAccessIllustration title="No access" />
          <OfflineIllustration title="Offline" />
          <NotFoundIllustration title="Not found" />
        </div>
      </Section>
    </div>
  );
}

export default function DesignGuidePage() {
  return (
    <RequirePermission permission="settings.manage">
      <DesignGuide />
    </RequirePermission>
  );
}
