'use client';

import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { LogoMark } from '@/components/brand/logo';
import { goBack } from '@/lib/app/navigate';

/** A phone screen's title bar: back (at least 44×44, FR-009) or the logo mark on a main screen (feature 012, T083), title and actions. */
export function ScreenHeader({ title, subtitle, back, actions }: { title: ReactNode; subtitle?: ReactNode; back?: string; actions?: ReactNode }) {
  return (
    <header className="flex min-h-14 shrink-0 items-center gap-1 border-b bg-card/95 px-2 backdrop-blur">
      {back && (
        <button type="button" aria-label="Back" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-accent" onClick={() => goBack(back)}>
          <ArrowLeft className="h-5 w-5" />
        </button>
      )}
      {!back && <LogoMark className="ml-2 h-7 w-7" />}
      <div className={back ? 'min-w-0 flex-1' : 'min-w-0 flex-1 px-2'}>
        <h1 className="truncate font-display text-base font-semibold tracking-tight">{title}</h1>
        {subtitle ? <p className="truncate text-xs text-muted-foreground">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
    </header>
  );
}
