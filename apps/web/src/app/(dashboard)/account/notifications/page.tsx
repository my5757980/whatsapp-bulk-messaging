'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { AlertPreferences } from '@/components/alerts/alert-preferences';
import { RequirePermission } from '@/components/require-permission';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/components/ui/toaster';
import { api, ApiError } from '@/lib/api-client';
import { appApi, deviceDescription, type NotificationPreferences, type PushDevice } from '@/lib/app/api';
import { turnOnAlerts } from '@/lib/app/push';
import { queryKeys } from '@/lib/query';

/** FR-037: at most 5 browsers or devices per member (enforced by the API). */
const MAX_DEVICES = 5;

const noSubscribe = () => () => undefined;

/** Account > Alerts (T088, FR-037): the new-message sound and browser alerts on up to 5 devices. */
export default function NotificationsPage() {
  return (
    <RequirePermission permission="inbox.view">
      <Alerts />
    </RequirePermission>
  );
}

function Alerts() {
  const queryClient = useQueryClient();
  const prefs = useQuery({ queryKey: queryKeys.notificationPrefs, queryFn: appApi.preferences });
  const devices = useQuery({ queryKey: queryKeys.pushDevices, queryFn: () => api<PushDevice[]>('/me/push-devices') });
  const vapid = useQuery({ queryKey: ['push-key'], queryFn: () => api<{ publicKey: string | null }>('/push/vapid-public-key'), staleTime: Infinity });
  const supported = useSyncExternalStore(noSubscribe, () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, () => false);
  const permission = useSyncExternalStore(noSubscribe, () => ('Notification' in window ? Notification.permission : 'default'), () => 'default');
  const refreshDevices = () => void queryClient.invalidateQueries({ queryKey: queryKeys.pushDevices });

  const setSound = (soundEnabled: boolean) =>
    queryClient.setQueryData<NotificationPreferences>(queryKeys.notificationPrefs, (old) => (old ? { ...old, soundEnabled } : old));
  const sound = useMutation({
    mutationFn: (soundEnabled: boolean) => appApi.savePreferences({ soundEnabled }),
    onMutate: (soundEnabled) => setSound(soundEnabled),
    onSuccess: (saved) => queryClient.setQueryData(queryKeys.notificationPrefs, saved),
    onError: (_error, soundEnabled) => {
      setSound(!soundEnabled);
      toast.error('The sound setting could not be saved');
    },
  });
  const turnOn = useMutation({
    // Feature 011: registered as a browser (or the installed app) with its platform.
    mutationFn: (publicKey: string) => turnOnAlerts(publicKey),
    onSuccess: () => {
      toast.success('Alerts are on for this browser');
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
  const blocker =
    vapid.data && publicKey === null
      ? 'Browser alerts are not set up on this server yet: an administrator needs to add the push keys.'
      : !supported
        ? 'This browser does not support alerts.'
        : permission === 'denied'
          ? "Alerts are blocked for this site in this browser's settings."
          : null;

  return (
    <div className="grid max-w-3xl gap-6">
      <h1 className="font-display text-h1 font-semibold tracking-tight">Alerts</h1>
      <Card>
        <CardHeader>
          <CardTitle>Sound</CardTitle>
          <CardDescription>A short chime when a customer writes in a chat you can see, while the dashboard is open in this browser.</CardDescription>
        </CardHeader>
        <CardContent>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={prefs.data?.soundEnabled ?? true} disabled={!prefs.data || sound.isPending} onChange={(e) => sound.mutate(e.target.checked)} />
            Play a sound for new customer messages
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Which alerts</CardTitle>
          <CardDescription>For all your browsers and devices, including the app on your phone.</CardDescription>
        </CardHeader>
        <CardContent>
          <AlertPreferences />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Browser alerts</CardTitle>
          <CardDescription>
            Alerts while the dashboard is closed: new customer messages in chats you can see, chats waiting for an agent, chats transferred to
            you, and mentions. Up to {MAX_DEVICES} browsers or devices. How alerts look depends on the browser and the device.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {blocker && <p className="text-sm text-muted-foreground">{blocker}</p>}
          <div>
            <Button onClick={() => publicKey && turnOn.mutate(publicKey)} disabled={Boolean(blocker) || !publicKey || turnOn.isPending}>
              {turnOn.isPending ? 'Turning on…' : 'Turn on alerts for this browser'}
            </Button>
          </div>
          <ul className="grid gap-2" aria-label="Browsers and devices">
            {devices.data?.map((device) => (
              <li key={device.id} data-testid="push-device" className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-medium">
                    {device.label ?? 'Browser'}
                    <Badge variant="outline">{deviceDescription(device)}</Badge>
                    {device.paused && <Badge variant="secondary">Paused</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Added {new Date(device.createdAt).toLocaleDateString()} ·{' '}
                    {device.lastSuccessAt ? `last alert ${new Date(device.lastSuccessAt).toLocaleString()}` : 'no alerts yet'}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" disabled={pause.isPending} onClick={() => pause.mutate({ id: device.id, paused: !device.paused })}>
                    {device.paused ? 'Resume' : 'Pause'}
                  </Button>
                  <Button variant="ghost" size="sm" className="text-destructive" disabled={remove.isPending} onClick={() => remove.mutate(device.id)}>
                    Remove
                  </Button>
                </div>
              </li>
            ))}
            {devices.data?.length === 0 && <li className="text-sm text-muted-foreground">No browsers or devices yet.</li>}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
