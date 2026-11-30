import { LogoMark } from './logo';

/**
 * The app getting ready (feature 012, FR-021): the logo breathing and one short line, instead of a bare
 * "Loading…". The breathing stops with reduced motion.
 */
export function LoadingMark({ label }: { label: string }) {
  return (
    <span className="grid justify-items-center gap-3">
      <LogoMark className="h-11 w-11 motion-safe:animate-pulse" />
      <span>{label}</span>
    </span>
  );
}
