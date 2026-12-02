'use client';

import type { Permission } from '@wbm/shared';
import { useSyncExternalStore } from 'react';
import { isStandalone, PHONE_MAX_WIDTH, phonePlatform } from './display';
import type { AppTab } from './navigate';

// Feature 011 (research R1, FR-002, FR-004): the install offer and where members land.

/** The event Chrome fires when the app can be installed (not in the DOM typings). */
export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

if (typeof window !== 'undefined') {
  // Captured as early as possible: the event can fire before any screen is ready.
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferred = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    notify();
  });
}

export type InstallState = 'installed' | 'prompt' | 'ios-steps' | 'unavailable';

/** What to offer: nothing in the installed app, a button where the browser allows it, steps on iPhone. */
export function installState(input: { standalone: boolean; promptAvailable: boolean; platform: string }): InstallState {
  if (input.standalone) return 'installed';
  if (input.promptAvailable) return 'prompt';
  if (input.platform === 'ios') return 'ios-steps';
  return 'unavailable';
}

function snapshot(): InstallState {
  return installState({ standalone: isStandalone(), promptAvailable: deferred !== null, platform: phonePlatform() });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(subscribe, snapshot, () => 'unavailable');
}

/** Shows the browser's install dialog; true when the member installed the app. */
export async function promptInstall(): Promise<boolean> {
  const event = deferred;
  if (!event) return false;
  await event.prompt();
  const choice = await event.userChoice;
  deferred = null;
  notify();
  return choice.outcome === 'accepted';
}

/** After sign-in: the installed app and phone-sized screens open the phone app, computers the dashboard. */
export function landingPath(input: { standalone: boolean; width: number }): string {
  // Feature 012 (T071): computers and tablets open the home page.
  return input.standalone || input.width < PHONE_MAX_WIDTH ? '/m' : '/';
}

/** The phone app's first screen: live chat for members who may use it, else the first allowed one. */
export function firstScreen(permissions: ReadonlySet<Permission> | readonly Permission[]): AppTab {
  const granted = new Set(permissions);
  if (granted.has('inbox.view')) return 'chats';
  if (granted.has('campaigns.view')) return 'results';
  if (granted.has('contacts.view')) return 'contacts';
  return 'more';
}
