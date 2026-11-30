'use client';

import { usePathname } from 'next/navigation';
import { ViewTransition, type ReactNode } from 'react';

/**
 * Page changes (feature 012, research R7): React 19.3's <ViewTransition> with the browser's View
 * Transitions API; no library. Keying by the path makes each navigation an exit/enter pair (layouts
 * persist, so a plain wrapper would never animate). The `page` class gets a short fade out and rise in
 * from globals.css; query changes (`?c=…`) and refreshes do not animate. Browsers without the API, and
 * reduced motion, change pages at once.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <ViewTransition key={pathname} enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
