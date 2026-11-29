'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Bell, ChevronRight, ExternalLink, LogOut, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useInstallState } from '@/lib/app/install';
import { useAppNavigate } from '@/lib/app/navigate';
import { signOutOnThisPhone } from '@/lib/app/sign-out';
import { usePermissions } from '@/lib/permissions';
import type { Me } from '@/lib/session';
import { InstallHelp } from '../install-help';
import { ScreenHeader } from '../screen-header';
import { AlertsScreen } from './alerts-screen';

const row = 'flex min-h-14 items-center gap-3 border-b px-4 text-sm';

/** More: the member, alerts, installing, two-factor sign-in, the full website and signing out. */
export function MoreScreen({ me, sub }: { me: Me; sub: string | null }) {
  const queryClient = useQueryClient();
  const navigate = useAppNavigate();
  const { can } = usePermissions();
  const install = useInstallState();
  const [signingOut, setSigningOut] = useState(false);

  if (sub === 'alerts') return <AlertsScreen />;

  return (
    <div className="flex h-full flex-col">
      <ScreenHeader title="More" />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="border-b p-4">
          <p className="font-medium">{me.name}</p>
          <p className="text-sm text-muted-foreground">
            {me.email} · {me.role.toLowerCase()}
          </p>
        </div>
        <nav aria-label="More">
          {can('inbox.view') && (
            <button type="button" className={`${row} w-full text-left`} onClick={() => navigate('/m/more/alerts')}>
              <Bell className="h-5 w-5" aria-hidden />
              <span className="flex-1">Alerts</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
            </button>
          )}
          <a href="/account/two-factor" className={row}>
            <ShieldCheck className="h-5 w-5" aria-hidden />
            <span className="flex-1">Two-factor sign-in</span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
          </a>
          <a href="/campaigns" className={row}>
            <ExternalLink className="h-5 w-5" aria-hidden />
            <span className="flex-1">Open the full website</span>
          </a>
        </nav>
        {install !== 'installed' && install !== 'unavailable' && (
          <section className="grid gap-3 border-b p-4" aria-label="Install the app">
            <h2 className="font-medium">Install the app</h2>
            <InstallHelp compact />
          </section>
        )}
        <div className="p-4">
          <Button
            variant="outline"
            className="min-h-11 w-full gap-2"
            disabled={signingOut}
            onClick={() => {
              setSigningOut(true);
              void signOutOnThisPhone(queryClient, me.id);
            }}
          >
            <LogOut className="h-4 w-4" aria-hidden />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </Button>
        </div>
      </div>
    </div>
  );
}
