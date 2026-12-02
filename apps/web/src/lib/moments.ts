/**
 * Key moments (feature 012, US4, T078): the page that finishes a step marks the moment, and the page it
 * leads to shows it once (the campaign after launching, the numbers list after connecting). Kept in this
 * tab's session storage, so a reload or another tab does not show it again.
 */
export type Moment = { kind: 'campaign-sent'; id: string } | { kind: 'number-connected'; label: string };

const KEY = 'wbm-moment';

export function markMoment(moment: Moment): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(moment));
  } catch {
    // Storage may be blocked; the moment is only a nicety.
  }
}

/** The waiting moment of this kind, removed as it is read; null when there is none. */
export function takeMoment<K extends Moment['kind']>(kind: K): Extract<Moment, { kind: K }> | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const moment = JSON.parse(raw) as Moment;
    if (moment.kind !== kind) return null;
    sessionStorage.removeItem(KEY);
    return moment as Extract<Moment, { kind: K }>;
  } catch {
    return null;
  }
}
