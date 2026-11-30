'use client';

import { ErrorIllustration } from '@/components/illustrations';
import { Button } from '@/components/ui/button';

/** Designed error page for a screen that failed to render (feature 012, FR-025, research R9). */
export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="flex min-h-[60dvh] items-center justify-center p-6">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <div className="w-44 sm:w-52">
          <ErrorIllustration decorative />
        </div>
        <h1 className="font-display text-h1 font-semibold tracking-tight">Something went wrong</h1>
        <p className="text-sm text-muted-foreground">This screen could not be shown. Trying again usually helps; your data is safe.</p>
        <Button onClick={reset}>Try again</Button>
      </div>
    </div>
  );
}
