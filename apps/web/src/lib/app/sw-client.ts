'use client';

import { useEffect, useState } from 'react';

// Feature 011 (research R3, contracts/service-worker.md §1 and §5): registers the worker, checks for a
// new version whenever the app opens or comes back, and lets a new version take over only at a safe
// moment: at start, when the app goes to the background, or within 10 seconds of opening if nothing
// has been typed. Drafts are in IndexedDB, so the reload never loses them.

export const OPEN_GRACE_MS = 10_000;
const LAST_SEEN_KEY = 'wbm-app-version';

let typedSinceOpen = false;
/** The composer calls this when the member types, so an update waits for a safer moment. */
export function noteTyping(): void {
  typedSinceOpen = true;
}

/** Whether a waiting version may take over now. */
export function shouldApplyUpdate(input: { atStart: boolean; hidden: boolean; openedAt: number; now: number; typed: boolean }): boolean {
  if (input.atStart || input.hidden) return true;
  return !input.typed && input.now - input.openedAt <= OPEN_GRACE_MS;
}

/** The version to announce as "Updated", if any: only when a different one was seen before. */
export function updateNotice(lastSeen: string | null, current: string | null): string | null {
  if (!current || !lastSeen || lastSeen === current) return null;
  return current;
}

function readLastSeen(): string | null {
  try {
    return window.localStorage.getItem(LAST_SEEN_KEY);
  } catch {
    return null;
  }
}

function writeLastSeen(version: string): void {
  try {
    window.localStorage.setItem(LAST_SEEN_KEY, version);
  } catch {
    // Private mode: the notice may show again, nothing else breaks.
  }
}

function askVersion(worker: ServiceWorker): Promise<string | null> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => {
      navigator.serviceWorker.removeEventListener('message', onMessage);
      resolve(null);
    }, 3_000);
    function onMessage(event: MessageEvent) {
      const data = event.data as { type?: string; version?: string } | null;
      if (data?.type !== 'VERSION' || typeof data.version !== 'string') return;
      window.clearTimeout(timer);
      navigator.serviceWorker.removeEventListener('message', onMessage);
      resolve(data.version);
    }
    navigator.serviceWorker.addEventListener('message', onMessage);
    worker.postMessage({ type: 'VERSION?' });
  });
}

/** Registers /sw.js (scope /, never from the HTTP cache) and keeps it current. */
export function useServiceWorker(enabled = true): { updatedTo: string | null; dismiss: () => void } {
  const [updatedTo, setUpdatedTo] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const container = navigator.serviceWorker;
    const openedAt = Date.now();
    let hadController = Boolean(container.controller);
    let reloading = false;
    let registration: ServiceWorkerRegistration | null = null;
    typedSinceOpen = false;

    const apply = (atStart: boolean) => {
      const waiting = registration?.waiting;
      if (!waiting || !container.controller) return;
      if (shouldApplyUpdate({ atStart, hidden: document.visibilityState === 'hidden', openedAt, now: Date.now(), typed: typedSinceOpen })) {
        waiting.postMessage({ type: 'SKIP_WAITING' });
      }
    };
    const onControllerChange = () => {
      // The first install also claims the page; only a replaced worker means a new version.
      if (!hadController) {
        hadController = true;
        return;
      }
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') apply(false);
      else void registration?.update().catch(() => undefined);
    };
    container.addEventListener('controllerchange', onControllerChange);
    document.addEventListener('visibilitychange', onVisibility);

    void (async () => {
      try {
        registration = await container.register('/sw.js', { scope: '/', updateViaCache: 'none' });
        apply(true);
        registration.addEventListener('updatefound', () => {
          const installing = registration?.installing;
          installing?.addEventListener('statechange', () => {
            if (installing.state === 'installed') apply(false);
          });
        });
        void registration.update().catch(() => undefined);
        const active = container.controller ?? registration.active;
        if (active) {
          const version = await askVersion(active);
          if (version) {
            setUpdatedTo(updateNotice(readLastSeen(), version));
            writeLastSeen(version);
          }
        }
      } catch {
        // No worker (private mode, unsupported browser): the app still works online.
      }
    })();

    return () => {
      container.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled]);

  return { updatedTo, dismiss: () => setUpdatedTo(null) };
}
