/**
 * FLIP for lists that reorder (feature 013, FR-010): given each row's top before and after a change,
 * the rows that moved and how far, so each can slide from where it was to where it is. When most rows
 * are new (another tab, another filter), the list changed rather than moved, and nothing slides.
 */
export interface FlipMove {
  id: string;
  /** Start offset in pixels: where the row was, relative to where it is now. */
  from: number;
}

export function flipMoves(before: ReadonlyMap<string, number>, after: ReadonlyMap<string, number>): FlipMove[] {
  if (before.size === 0 || after.size === 0) return [];
  let shared = 0;
  for (const id of after.keys()) if (before.has(id)) shared++;
  if (shared * 2 < Math.max(before.size, after.size)) return [];
  const moves: FlipMove[] = [];
  for (const [id, top] of after) {
    const was = before.get(id);
    if (was === undefined) continue;
    const from = was - top;
    if (Math.abs(from) >= 1) moves.push({ id, from });
  }
  return moves;
}
