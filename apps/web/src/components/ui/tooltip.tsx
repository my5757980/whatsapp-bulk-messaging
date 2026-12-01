'use client';

import { useRef, useState, type ReactElement, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

type Side = 'top' | 'right' | 'bottom' | 'left';

const PLACE: Record<Side, (r: DOMRect) => { left: number; top: number; transform: string }> = {
  top: (r) => ({ left: r.left + r.width / 2, top: r.top - 8, transform: 'translate(-50%, -100%)' }),
  bottom: (r) => ({ left: r.left + r.width / 2, top: r.bottom + 8, transform: 'translate(-50%, 0)' }),
  right: (r) => ({ left: r.right + 8, top: r.top + r.height / 2, transform: 'translate(0, -50%)' }),
  left: (r) => ({ left: r.left - 8, top: r.top + r.height / 2, transform: 'translate(-100%, -50%)' }),
};

/**
 * A short label on hover or keyboard focus (feature 012, FR-003, FR-009). Never the only place for
 * important information: touch screens do not show it, and the control keeps its own accessible name,
 * so the label is only visual (aria-hidden).
 *
 * A few lines with a portal instead of a tooltip library, so no page pays for one on its first load
 * (FR-034). It opens after a short pause, closes as soon as the pointer or focus leaves, and is drawn above
 * scroll boxes and dialogs.
 */
export function Tooltip({
  content,
  children,
  side = 'top',
  className,
  when,
}: {
  content: ReactNode;
  children: ReactElement;
  side?: Side;
  className?: string;
  /** Show only while this media query matches (e.g. the menu's icon rail). */
  when?: string;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [place, setPlace] = useState<ReturnType<(typeof PLACE)[Side]> | null>(null);

  const show = (delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (!box.current || (when && !window.matchMedia(when).matches)) return;
      setPlace(PLACE[side](box.current.getBoundingClientRect()));
    }, delay);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    setPlace(null);
  };

  return (
    <span
      ref={box}
      className="inline-flex"
      onPointerEnter={(event) => event.pointerType === 'mouse' && show(300)}
      onPointerLeave={hide}
      onPointerDown={hide}
      onFocus={() => show(0)}
      onBlur={hide}
    >
      {children}
      {place
        ? createPortal(
            <span
              aria-hidden
              style={place}
              className={cn('pointer-events-none fixed z-[60] max-w-xs animate-layer-in rounded-md bg-ink px-2.5 py-1.5 text-xs font-medium text-ink-foreground shadow-overlay', className)}
            >
              {content}
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}
