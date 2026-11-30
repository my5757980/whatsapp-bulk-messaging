'use client';

import { WifiOff } from 'lucide-react';

/** FR-018: shown while the phone has no connection; what was loaded stays readable. */
export function OfflineBanner() {
  return (
    <div role="status" data-testid="offline-banner" className="flex items-center gap-2 border-b bg-warning-soft px-4 py-2 text-sm">
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden />
      <span>You&apos;re offline. Showing what was loaded before; sending is paused.</span>
    </div>
  );
}
