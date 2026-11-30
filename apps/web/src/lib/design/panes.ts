// Feature 012 (FR-005, research R5, data-model §3 pattern P): which panes of a multi-pane screen show at a
// given width. Phones (a container under 672 px) show one pane, chosen by the URL (`?pane=`), so the
// phone's back button walks back through panes. From 672 px every pane whose `from` width is reached
// shows: a portrait tablet next to the 72 px icon rail leaves 696 px, enough for two panes. The CSS in
// components/ui/panes.tsx follows these same rules with container queries, so nothing jumps after load.

export type PaneFrom = 'tablet' | 'laptop' | 'desktop' | 'wide';

/** The width, in px, from which a pane shows next to the others. */
// Container widths: a 1280 px laptop with the side menu leaves about 1020 px, enough for live chat's three
// panes at 'laptop'.
export const PANE_FROM_PX: Record<PaneFrom, number> = { tablet: 672, laptop: 960, desktop: 1024, wide: 1280 };

/** Below this width, one pane at a time. */
export const ONE_PANE_BELOW_PX = 672;

export interface PaneRule {
  id: string;
  from?: PaneFrom;
}

/** The pane that shows on phones: the URL's pane when it exists, else the first. */
export function activePane(panes: readonly PaneRule[], urlPane: string | null | undefined): string {
  return panes.some((pane) => pane.id === urlPane) ? (urlPane as string) : (panes[0]?.id ?? '');
}

/** The ids of the panes that show at `width` (the panes' container, in CSS px). */
export function visiblePanes(width: number, panes: readonly PaneRule[], urlPane: string | null | undefined): string[] {
  if (panes.length === 0) return [];
  if (width < ONE_PANE_BELOW_PX) return [activePane(panes, urlPane)];
  return panes.filter((pane) => width >= PANE_FROM_PX[pane.from ?? 'tablet']).map((pane) => pane.id);
}

/** The URL of the same screen with another pane chosen (other query values kept). */
export function paneHref(pathname: string, search: string, paneId: string, param = 'pane'): string {
  const params = new URLSearchParams(search);
  params.set(param, paneId);
  return `${pathname}?${params.toString()}`;
}
