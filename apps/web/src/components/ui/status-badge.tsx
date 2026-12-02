import { statusStyle, type StatusDomain, type Tone } from '@/lib/design/status';
import { cn } from '@/lib/utils';

/** Tone → colours (the only place that does this; contrast checked in tests/design-contrast.test.ts). */
const TONE_CLASS: Record<Tone, string> = {
  success: 'bg-success-soft text-success-soft-foreground',
  info: 'bg-info-soft text-info-soft-foreground',
  progress: 'bg-primary-soft text-primary-soft-foreground',
  warning: 'bg-warning-soft text-warning-text',
  danger: 'bg-danger-soft text-danger-soft-foreground',
  neutral: 'bg-muted text-muted-foreground',
  ai: 'bg-ai-soft text-ai-soft-foreground',
};

const DOT_CLASS: Record<Tone, string> = {
  success: 'bg-success',
  info: 'bg-info',
  progress: 'bg-primary',
  warning: 'bg-warning',
  danger: 'bg-destructive',
  neutral: 'bg-muted-foreground/60',
  ai: 'bg-ai',
};

export function toneClass(tone: Tone): string {
  return TONE_CLASS[tone];
}

/**
 * A status shown the same way everywhere (feature 012, FR-015): a soft pill with a dot and the label,
 * so the meaning never depends on colour alone (WCAG 1.4.1).
 */
export function StatusBadge({
  domain,
  value,
  className,
  label,
  ...rest
}: {
  domain: StatusDomain;
  value: string;
  className?: string;
  label?: string;
  /** Test ids and other data attributes. */
  [data: `data-${string}`]: string | undefined;
}) {
  const style = statusStyle(domain, value);
  return (
    <span
      {...rest}
      data-tone={style.tone}
      className={cn('inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', TONE_CLASS[style.tone], className)}
    >
      <span aria-hidden className={cn('h-1.5 w-1.5 shrink-0 rounded-full', DOT_CLASS[style.tone])} />
      <span className="truncate">{label ?? style.label}</span>
    </span>
  );
}
