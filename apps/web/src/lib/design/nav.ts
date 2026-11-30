import type { Permission } from '@wbm/shared';
import {
  Bot,
  House,
  CalendarClock,
  ChartColumn,
  ClipboardList,
  CodeXml,
  CreditCard,
  Droplets,
  FileText,
  Gauge,
  Link2,
  Megaphone,
  MessagesSquare,
  MousePointerClick,
  Plug,
  Settings,
  ShoppingBag,
  Target,
  Users,
  Workflow,
  type LucideIcon,
} from 'lucide-react';

/**
 * The side menu (feature 012, research R6): the same screens and labels as before (tests and habits use
 * them), grouped by what the team does. Items show only with their permission; empty groups are hidden.
 */
export interface NavItem {
  href: string;
  label: string;
  /** Shown to everyone when left out (the home page). */
  permission?: Permission;
  icon: LucideIcon;
  /** Other path prefixes that belong to this item. */
  match?: string[];
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  // Feature 012 (T071): the home page, for every member.
  { id: 'home', label: 'Overview', items: [{ href: '/', label: 'Home', icon: House }] },
  {
    id: 'conversations',
    label: 'Conversations',
    items: [{ href: '/inbox', label: 'Live chat', permission: 'inbox.view', icon: MessagesSquare }],
  },
  {
    id: 'campaigns',
    label: 'Campaigns',
    items: [
      { href: '/campaigns', label: 'Campaigns', permission: 'campaigns.view', icon: Megaphone },
      { href: '/drips', label: 'Drips', permission: 'campaigns.view', icon: Droplets },
      { href: '/automations', label: 'Automations', permission: 'campaigns.view', icon: CalendarClock },
    ],
  },
  {
    id: 'automation',
    label: 'Automation',
    items: [
      { href: '/flows', label: 'Flows', permission: 'flows.manage', icon: Workflow },
      { href: '/ai-agents', label: 'AI agents', permission: 'ai.manage', icon: Bot },
    ],
  },
  {
    id: 'audience',
    label: 'Audience',
    items: [{ href: '/contacts', label: 'Contacts', permission: 'contacts.view', icon: Users }],
  },
  {
    id: 'content',
    label: 'Content',
    items: [
      { href: '/templates', label: 'Templates', permission: 'templates.view', icon: FileText },
      { href: '/forms', label: 'Forms', permission: 'forms.manage', icon: ClipboardList },
      { href: '/catalog', label: 'Catalog', permission: 'integrations.manage', icon: ShoppingBag },
    ],
  },
  {
    id: 'growth',
    label: 'Growth',
    items: [
      { href: '/ads', label: 'Ads', permission: 'campaigns.view', icon: Target },
      { href: '/payments', label: 'Payments', permission: 'payments.view', icon: CreditCard },
      { href: '/website-button', label: 'Website button', permission: 'campaigns.view', icon: MousePointerClick },
      { href: '/tools/whatsapp-link', label: 'Link generator', permission: 'templates.view', icon: Link2, match: ['/tools'] },
      { href: '/integrations/stores', label: 'Integrations', permission: 'campaigns.view', icon: Plug, match: ['/integrations'] },
    ],
  },
  {
    id: 'insights',
    label: 'Insights',
    items: [
      { href: '/reports', label: 'Reports', permission: 'reports.view', icon: ChartColumn },
      { href: '/ai-usage', label: 'AI usage', permission: 'ai.usage', icon: Gauge },
      { href: '/api-messages', label: 'API messages', permission: 'campaigns.view', icon: CodeXml },
    ],
  },
];

/** Kept at the bottom of the menu. */
export const SETTINGS_ITEM: NavItem & { permission: Permission } = {
  href: '/settings/numbers',
  label: 'Settings',
  permission: 'settings.view',
  icon: Settings,
  match: ['/settings', '/numbers', '/account'],
};

/** The groups with only the items `can` allows; empty groups left out. */
export function visibleGroups(can: (permission: Permission) => boolean): NavGroup[] {
  return NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => !item.permission || can(item.permission)) })).filter((group) => group.items.length > 0);
}

/** Whether `pathname` is inside this item: its first path segment, or one of its extra prefixes. */
export function isActive(item: NavItem, pathname: string): boolean {
  const prefixes = [item.href.split('/').slice(0, 2).join('/'), ...(item.match ?? [])];
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
