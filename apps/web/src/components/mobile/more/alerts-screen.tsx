'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, useSyncExternalStore } from 'react';
import { AlertPreferences } from '@/components/alerts/alert-preferences';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import { api, ApiError } from '@/lib/api-client';
import { appApi, deviceDescription, type PushDevice } from '@/lib/app/api';
import { isStandalone, phonePlatform } from '@/lib/app/display';
import { OFFLINE_REASON, useOnline } from '@/lib/app/online';
import { alertsBlocker, BLOCKER_TEXT, thisDeviceId, turnOnAlerts } from '@/lib/app/push';
import { queryKeys } from '@/lib/query';
import { ScreenHeader } from '../screen-header';

const MAX_DEVICES = 5;
const noSubscribe = () => () => undefined;

/**
 * More → Alerts on the phone (US3, T035): turning alerts on for this phone (on iPhone only in the
 * installed app, after an explanation), the alert kinds and hidden text, and the member's devices.
 */
export function AlertsScreen() {
  const queryClient = useQueryClient();
  const online = useOnline();
  const devices = useQuery({ queryKey: queryKeys.pushDevices, queryFn: appApi.devices });
  const vapid = useQuery({ queryKey: ['push-key'], queryFn: () => api<{ publicKey: string | null }>('/push/vapid-public-key'), staleTime: Infinity });
  const supported = useSyncExternalStore(noSubscribe, () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, () => false);
  const permission = useSyncExternalStore(noSubscribe, () => ('Notification' in window ? Notification.permission : 'default'), () => 'default' as NotificationPermission);
  const standalone = useSyncExternalStore(noSubscribe, () => isStandalone(), () => false);
  const platform = useSyncExternalStore(noSubscribe, () => phonePlatform(), () => 'other');
  const [explained, setExplained] = useState(false);
  const refreshDevices = () => void queryClient.invalidateQueries({ queryKey: queryKeys.pushDevices });

  const turnOn = useMutation({
    mutationFn: (publicKey: string) => turnOnAlerts(publicKey),
    onSuccess: () => {
      toast.success('Alerts are on for this phone');
      refreshDevices();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : 'Alerts could not be turned on'),
  });
  const pause = useMutation({
    mutationFn: ({ id, paused }: { id: string; paused: boolean }) => api<PushDevice>(`/me/push-devices/${id}`, { method: 'PATCH', json: { paused } }),
    onSuccess: refreshDevices,
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'The device could not be changed'),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api(`/me/push-devices/${id}`, { method: 'DELETE' }),
    onSuccess: refreshDevices,
    onError: (error) => toast.error(error instanceof ApiError ? error.message : 'The device could not be removed'),
  });

  const publicKey = vapid.data?.publicKey ?? null;
  const blocker = alertsBlocker({ publicKey: vapid.data ? vapid.data.publicKey : undefined, supported, permission, platform, standalone });
  const mine = thisDeviceId();
  const onHere = Boolean(mine && devices.data?.some((d) => d.id === mine));
  // iPhone asks only once and never again after "Don't Allow": explain first (research R5).
  const needsExplanation = platform === 'ios' && !explained;

  return (
    <div className="flex h-full flex-col">
      <ScreenHeader title="Alerts" back="/m/more" />
      <div className="grid min-h-0 flex-1 content-start gap-6 overflow-y-auto p-4">
        <section className="grid gap-3" aria-labelledby="this-phone">
          <h2 id="this-phone" className="font-medium">
            This phone
          </h2>
          {onHere ? (
            <p className="text-sm">Alerts are on for this phone.</p>
          ) : blocker ? (
            <p className="text-sm text-muted-foreground" data-testid="alerts-blocker">
              {BLOCKER_TEXT[blocker]}
            </p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Get an alert when a customer needs you, even while the app is closed. Tapping an alert opens the chat. Your phone asks for permission once.
              </p>
              {needsExplanation ? (
                <Button className="min-h-11" variant="outline" onClick={() => setExplained(true)}>
                  Continue
                </Button>
              ) : (
                <Button className="min-h-11" onClick={() => publicKey && turnOn.mutate(publicKey)} disabled={!publicKey || turnOn.isPending || !online}>
                  {turnOn.isPending ? 'Turning on…' : 'Turn on alerts'}
                </Button>
              )}
              {!online && <p className="text-xs text-muted-foreground">{OFFLINE_REASON}</p>}
            </>
          )}
        </section>

        <section>
          <AlertPreferences />
        </section>

        <section className="grid gap-2" aria-labelledby="devices">
          <h2 id="devices" className="font-medium">
            Your devices
          </h2>
          <p className="text-xs text-muted-foreground">Alerts go to at most {MAX_DEVICES} browsers or devices.</p>
          <ul className="grid gap-2" aria-label="Browsers and devices">
            {devices.data?.map((device) => (
              <li key={device.id} data-testid="push-device" className="grid gap-2 rounded-md border p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2 font-medium">
                  {deviceDescription(device)}
                  {device.id === mine && <Badge variant="secondary">This phone</Badge>}
                  {device.paused && <Badge variant="secondary">Paused</Badge>}
                </div>
                <div className="text-xs text-muted-foreground">{device.label ?? ''}</div>
                <div className="flex gap-2">
                  <Button variant="outline" className="min-h-11 flex-1" disabled={pause.isPending || !online} onClick={() => pause.mutate({ id: device.id, paused: !device.paused })}>
                    {device.paused ? 'Resume' : 'Pause'}
                  </Button>
                  <Button variant="ghost" className="min-h-11 flex-1 text-destructive" disabled={remove.isPending || !online} onClick={() => remove.mutate(device.id)}>
                    Remove
                  </Button>
                </div>
              </li>
            ))}
            {devices.data?.length === 0 && <li className="text-sm text-muted-foreground">No browsers or devices yet.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
