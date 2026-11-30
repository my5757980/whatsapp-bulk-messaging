'use client';

import type { Permission } from '@wbm/shared';
import type { ReactNode } from 'react';
import { SubNav } from '@/components/ui/sub-nav';
import { PageHeader } from '@/components/ui/page-header';
import { usePermissions } from '@/lib/permissions';

const TABS: Array<{ href: string; label: string; permission: Permission }> = [
  { href: '/settings/numbers', label: 'WhatsApp numbers', permission: 'numbers.view' },
  { href: '/settings/attributes', label: 'Attributes & tags', permission: 'contacts.view' },
  // Feature 010: tags added automatically.
  { href: '/settings/automatic-tags', label: 'Automatic tags', permission: 'settings.view' },
  { href: '/settings/global-attributes', label: 'Global attributes', permission: 'contacts.view' },
  { href: '/settings/keywords', label: 'Consent keywords', permission: 'settings.view' },
  { href: '/settings/rate-card', label: 'Rate card', permission: 'campaigns.view' },
  { href: '/settings/team', label: 'Team', permission: 'users.manage' },
  { href: '/settings/security', label: 'Security', permission: 'users.manage' },
  { href: '/settings/live-chat', label: 'Live chat', permission: 'livechat.settings' },
  { href: '/settings/saved-replies', label: 'Saved replies', permission: 'inbox.view' },
  { href: '/settings/media-library', label: 'Media library', permission: 'inbox.view' },
  { href: '/settings/api-keys', label: 'API keys', permission: 'apikeys.manage' },
  { href: '/settings/one-time-codes', label: 'One-time codes', permission: 'settings.view' },
  { href: '/settings/webhooks', label: 'Webhooks', permission: 'integrations.manage' },
  { href: '/settings/audit', label: 'Audit log', permission: 'audit.view' },
  // Feature 012 (T054): the identity as the app draws it.
  { href: '/settings/design', label: 'Design guide', permission: 'settings.manage' },
];

/**
 * Settings sub-navigation (T130; feature 012, T029): a list down the side from 1024 px, a strip of chips
 * that scrolls sideways inside itself on smaller screens.
 */
export default function SettingsLayout({ children }: { children: ReactNode }) {
  const { can } = usePermissions();
  return (
    <div className="grid gap-5">
      <PageHeader title="Settings" description="Numbers, people, security, live chat, messages and connections, in one place." />
      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start">
        <SubNav label="Settings" side items={TABS.filter((t) => can(t.permission))} className="lg:sticky lg:top-24" />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
