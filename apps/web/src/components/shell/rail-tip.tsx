'use client';

import { useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** The icon rail's width range: the menu shows icons only. */
const RAIL = '(min-width: 768px) and (max-width: 1023.98px)';

/**
 * The icon rail's labels (feature 012, research R6, FR-034): on hover and keyboard focus, beside the icon.
 * The links keep their own accessible names, so the label is only visual (aria-hidden). It is drawn in a
 * portal, so the rail's scroll box does not cut it off, and it is a few lines instead of a tooltip library
 * on every page's first load.
 */
export function RailTip({ label, children }: { label: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);

  const show = () => {
    if (!box.current || !window.matchMedia(RAIL).matches) return;
    const rect = box.current.getBoundingClientRect();
    setAt({ x: rect.right + 8, y: rect.top + rect.height / 2 });
  };
  const hide = () => setAt(null);

  return (
    <div ref={box} onPointerEnter={show} onPointerLeave={hide} onFocus={show} onBlur={hide}>
      {children}
      {at
        ? createPortal(
            <span
              aria-hidden
              style={{ left: at.x, top: at.y }}
              className="pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-xs font-medium text-ink-foreground shadow-overlay motion-safe:animate-rise"
            >
              {label}
            </span>,
            document.body,
          )
        : null}
    </div>
  );
}
