'use client';

import { X } from 'lucide-react';

/** FR-005: told once that a new version arrived without reinstalling. */
export function UpdatedNotice({ onClose }: { onClose: () => void }) {
  return (
    <div role="status" data-testid="updated-notice" className="flex items-center justify-between gap-2 border-b bg-primary-soft px-4 py-2 text-sm text-primary-soft-foreground">
      <span>Updated: you are on the newest version of the app.</span>
      <button type="button" aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-accent" onClick={onClose}>
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
