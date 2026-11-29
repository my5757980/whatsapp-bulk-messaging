'use client';

import { api } from '../api-client';
import type { PushDevice } from './api';
import { deviceKind, phonePlatform } from './display';

// Feature 011 (US3, research R5): turning alerts on and off for this browser or installed app. On iPhone,
// alerts work only in the app opened from the home screen, and the permission may be asked only after
// a tap; a refusal there is final, so the screen explains alerts before asking.

const DEVICE_KEY = 'wbm-push-device';

export type AlertsBlocker = 'not-configured' | 'ios-needs-home-screen' | 'unsupported' | 'denied';

export function alertsBlocker(input: {
  publicKey: string | null | undefined;
  supported: boolean;
  permission: NotificationPermission;
  platform: string;
  standalone: boolean;
}): AlertsBlocker | null {
  // On iPhone the home-screen step comes first: nothing else works in a Safari tab.
  if (input.platform === 'ios' && !input.standalone) return 'ios-needs-home-screen';
  if (input.publicKey === null) return 'not-configured';
  if (!input.supported) return 'unsupported';
  if (input.permission === 'denied') return 'denied';
  return null;
}

export const BLOCKER_TEXT: Record<AlertsBlocker, string> = {
  'not-configured': 'Alerts are not set up on this server yet: an administrator needs to add the push keys.',
  'ios-needs-home-screen':
    "On iPhone, alerts work only in the app on your home screen. In Safari, tap Share, choose Add to Home Screen, open the app from its icon and turn on alerts there.",
  unsupported: 'This browser does not support alerts.',
  denied: "Alerts are blocked for this app. Allow notifications for it in your phone's or browser's settings, then come back.",
};

/** The VAPID key (base64url) as the bytes PushManager.subscribe expects. */
function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function sameKey(current: ArrayBuffer | null, key: Uint8Array): boolean {
  if (!current) return false;
  const bytes = new Uint8Array(current);
  return bytes.length === key.length && bytes.every((value, i) => value === key[i]);
}

/** Asks for permission (call it from a tap), registers the worker and subscribes here. */
async function subscribeHere(publicKey: string): Promise<PushSubscriptionJSON> {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Alerts were not allowed here.');
  await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
  const registration = await navigator.serviceWorker.ready;
  const key = keyBytes(publicKey);
  let subscription = await registration.pushManager.getSubscription();
  // A subscription made with an older server key cannot receive alerts any more.
  if (subscription && !sameKey(subscription.options.applicationServerKey, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  return subscription.toJSON();
}

function rememberDevice(id: string): void {
  try {
    window.localStorage.setItem(DEVICE_KEY, id);
  } catch {
    // Without storage, sign-out still unsubscribes, and the push service drops the device.
  }
}

/** The device this browser or app registered, if any. */
export function thisDeviceId(): string | null {
  return rememberedDevice();
}

function rememberedDevice(): string | null {
  try {
    return window.localStorage.getItem(DEVICE_KEY);
  } catch {
    return null;
  }
}

function forgetDevice(): void {
  try {
    window.localStorage.removeItem(DEVICE_KEY);
  } catch {
    // Nothing stored.
  }
}

/** Turns alerts on here and registers the device as the app or a browser, with its platform (FR-010). */
export async function turnOnAlerts(publicKey: string): Promise<PushDevice> {
  const subscription = await subscribeHere(publicKey);
  const device = await api<PushDevice>('/me/push-devices', {
    method: 'POST',
    json: {
      endpoint: subscription.endpoint,
      keys: { p256dh: subscription.keys?.p256dh, auth: subscription.keys?.auth },
      kind: deviceKind(),
      platform: phonePlatform(),
    },
  });
  rememberDevice(device.id);
  return device;
}

/**
 * At sign-out (FR-020): removes this device while the session is still valid, then unsubscribes. If
 * the removal fails (offline), the push service answers 404/410 for the old endpoint and the api
 * deletes the device at the next alert.
 */
export async function turnOffAlertsHere(): Promise<void> {
  const id = rememberedDevice();
  if (id) await api(`/me/push-devices/${id}`, { method: 'DELETE' }).catch(() => undefined);
  forgetDevice();
  try {
    const registration = await navigator.serviceWorker?.getRegistration('/');
    const subscription = await registration?.pushManager.getSubscription();
    await subscription?.unsubscribe();
  } catch {
    // No worker or no subscription here.
  }
}
