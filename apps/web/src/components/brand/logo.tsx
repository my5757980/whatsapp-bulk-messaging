'use client';

import { useId } from 'react';
import { cn } from '@/lib/utils';

/**
 * The platform's own mark (feature 012, research R8, constitution Principle II): a rounded speech bubble,
 * lagoon to iris, with a rising wave inside, for messages that move a business forward. Next to it, the
 * company's name (the APP_NAME setting).
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  const gradient = useId();
  return (
    <svg viewBox="0 0 32 32" className={cn('h-8 w-8 shrink-0', className)} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <defs>
        <linearGradient id={gradient} x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0" className="[stop-color:var(--primary-bright)]" />
          <stop offset="1" className="[stop-color:var(--ai)]" />
        </linearGradient>
      </defs>
      <path
        d="M16 3C8.8 3 3 8.3 3 14.9c0 3.3 1.4 6.2 3.7 8.4l-1.1 4.9a.9.9 0 0 0 1.2 1l5.2-2.3c1.3.4 2.6.6 4 .6 7.2 0 13-5.3 13-11.9S23.2 3 16 3Z"
        fill={`url(#${gradient})`}
      />
      <path d="M8.6 18.2c2.3 0 3-4.6 5.5-4.6s2.6 3.1 5 3.1 2.7-3.4 4.3-3.4" fill="none" className="stroke-primary-foreground" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ name, className, tone = 'dark' }: { name: string; className?: string; tone?: 'dark' | 'light' }) {
  return (
    <span className={cn('flex min-w-0 items-center gap-2.5', className)}>
      <LogoMark />
      <span className={cn('truncate font-display text-base font-semibold tracking-tight', tone === 'light' ? 'text-ink-foreground' : 'text-foreground')}>{name}</span>
    </span>
  );
}
