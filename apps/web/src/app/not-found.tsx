import Link from 'next/link';
import { NotFoundIllustration } from '@/components/illustrations';
import { buttonVariants } from '@/components/ui/button';

/** Designed "not found" page (feature 012, FR-025, research R9). */
export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center bg-background p-6">
      <div className="flex max-w-md flex-col items-center gap-4 text-center">
        <div className="w-48 sm:w-56">
          <NotFoundIllustration decorative />
        </div>
        <h1 className="font-display text-h1 font-semibold tracking-tight">This page is not here</h1>
        <p className="text-sm text-muted-foreground">The link may be old, or the page was moved. Everything else is where you left it.</p>
        <Link href="/" className={buttonVariants()}>
          Go to the start
        </Link>
      </div>
    </main>
  );
}
