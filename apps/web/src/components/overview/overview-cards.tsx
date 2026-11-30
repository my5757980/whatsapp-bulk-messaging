'use client';

import { formatMinor } from '@wbm/shared';
import { Bot, CreditCard, Droplets, Megaphone, MessagesSquare, Reply, Send, Target, type LucideIcon } from 'lucide-react';
import { StaggerItem } from '@/components/motion/stagger';
import { StatCard } from '@/components/ui/stat-card';
import { formatNumber } from '@/lib/format';
import { percent, type Overview } from '@/lib/overview';

interface Card {
  key: string;
  label: string;
  value: number;
  format?: (n: number) => string;
  hint: string;
  href: string;
  icon: LucideIcon;
}

/** The cards a member's sections allow, in the order a manager reads them. */
function cardsFor(o: Overview): Card[] {
  const cards: Card[] = [];
  if (o.messages) {
    const t = o.messages.totals;
    const delivered = percent(t.delivered, t.sent);
    const read = percent(t.read, t.sent);
    cards.push({
      key: 'sent',
      label: 'Messages sent',
      value: t.sent,
      hint: delivered ? `${delivered} delivered · ${read} read` : 'No campaign messages in this period',
      href: '/reports',
      icon: Send,
    });
    cards.push({ key: 'replied', label: 'Replied', value: t.replied, hint: 'Contacts who wrote back within 3 days', href: '/reports', icon: Reply });
  }
  if (o.chats) {
    cards.push({ key: 'chats', label: 'Open chats', value: o.chats.open, hint: `${formatNumber(o.chats.waiting)} waiting for an agent · ${formatNumber(o.chats.taken)} taken`, href: '/inbox', icon: MessagesSquare });
  }
  if (o.campaigns) {
    cards.push({ key: 'campaigns', label: 'Campaigns running', value: o.campaigns.running, hint: `${formatNumber(o.campaigns.scheduled)} scheduled`, href: '/campaigns', icon: Megaphone });
  }
  if (o.payments) {
    const currency = o.payments.currency;
    cards.push({
      key: 'payments',
      label: 'Paid',
      value: o.payments.paidMinor,
      format: (n) => formatMinor(Math.round(n), currency),
      hint: `${formatNumber(o.payments.paidCount)} payments`,
      href: '/payments',
      icon: CreditCard,
    });
  }
  if (o.ai) {
    cards.push({ key: 'ai', label: 'AI conversations', value: o.ai.conversations, hint: `${formatNumber(o.ai.replies)} replies · ${formatNumber(o.ai.handedOver)} handed to a person`, href: '/ai-agents', icon: Bot });
  }
  if (o.drips) {
    cards.push({ key: 'drips', label: 'Drips running', value: o.drips.active, hint: `${formatNumber(o.drips.enrolled)} joined · ${formatNumber(o.drips.finished)} finished`, href: '/drips', icon: Droplets });
  }
  if (o.ads) {
    cards.push({ key: 'ads', label: 'Chats from ads', value: o.ads.chats, hint: `${formatNumber(o.ads.active)} ads running`, href: '/ads', icon: Target });
  }
  return cards;
}

/** The home page's key numbers (feature 012, US5): each card counts up once and opens its page. */
export function OverviewCards({ overview }: { overview: Overview }) {
  const cards = cardsFor(overview);
  if (cards.length === 0) return null;
  return (
    <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="overview-cards">
      {cards.map((card, i) => (
        <StaggerItem key={card.key} index={i} className="grid">
          <StatCard label={card.label} value={card.value} format={card.format} hint={card.hint} href={card.href} icon={card.icon} />
        </StaggerItem>
      ))}
    </section>
  );
}
