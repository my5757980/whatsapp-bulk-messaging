'use client';

import { Share, SquarePlus, X } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import { isPhoneWidth } from '@/lib/app/display';
import { promptInstall, useInstallState } from '@/lib/app/install';
import { useServiceWorker } from '@/lib/app/sw-client';

// Feature 011 (US1, FR-002, research R1): an Install app button where the browser offers installing,
// and the two Share-menu steps on iPhone, where it does not.

const DISMISSED_KEY = 'wbm-install-dismissed';
const noSubscribe = () => () => undefined;

function readDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

/** The install offer itself: a button, or the iPhone steps. Renders nothing once installed. */
export function InstallHelp({ compact = false }: { compact?: boolean }) {
  const state = useInstallState();
  if (state === 'installed' || state === 'unavailable') return null;
  if (state === 'prompt') {
    return (
      <Button
        type="button"
        className="min-h-11 w-full"
        onClick={() => void promptInstall().then((installed) => installed && toast.success('The app is on your home screen'))}
      >
        Install app
      </Button>
    );
  }
  return (
    <div className="grid gap-2 text-sm" data-testid="ios-install-steps">
      {!compact && <p className="font-medium">Add the app to your home screen</p>}
      <ol className="grid gap-2">
        <li className="flex items-center gap-2">
          <Share className="h-5 w-5 shrink-0 text-primary" aria-hidden />
          <span>
            1. Tap <strong>Share</strong> in Safari&apos;s toolbar.
          </span>
        </li>
        <li className="flex items-center gap-2">
          <SquarePlus className="h-5 w-5 shrink-0 text-primary" aria-hidden />
          <span>
            2. Choose <strong>Add to Home Screen</strong>, then open the app from its icon.
          </span>
        </li>
      </ol>
      <p className="text-xs text-muted-foreground">On iPhone, alerts work only in the app opened from the home screen.</p>
    </div>
  );
}

/** On the sign-in page of phone-sized screens: the worker is registered, which installing needs, and the offer shown. */
export function PhoneSignInExtras() {
  const phone = useSyncExternalStore(noSubscribe, () => isPhoneWidth(), () => false);
  const state = useInstallState();
  useServiceWorker(phone);
  if (!phone || state === 'installed' || state === 'unavailable') return null;
  return (
    <div className="w-full max-w-sm rounded-lg border bg-background p-4" data-testid="sign-in-install">
      <InstallHelp />
    </div>
  );
}

/** A dismissible offer at the top of the phone app while it runs in the browser. */
export function InstallBanner() {
  const state = useInstallState();
  const stored = useSyncExternalStore(noSubscribe, readDismissed, () => true);
  const [dismissed, setDismissed] = useState(false);
  if (stored || dismissed || state === 'installed' || state === 'unavailable') return null;
  const close = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // The banner comes back next time; nothing else breaks.
    }
  };
  return (
    <div className="relative border-b bg-muted/60 px-4 py-3 pr-14" data-testid="install-banner">
      <InstallHelp compact={state === 'ios-steps'} />
      <button type="button" aria-label="Not now" className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full hover:bg-accent" onClick={close}>
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
