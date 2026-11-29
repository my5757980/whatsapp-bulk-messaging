# Contract: The Lagoon & Ink Design Guide

**Feature**: 012-responsive-redesign. This is the contract every screen follows (FR-013, FR-014).
The admin screen `/settings/design` renders the same rules live.

## 1. Tokens

- **Colors:** only the tokens of data-model §1. Components and pages never use raw hex, `rgb()` or
  Tailwind palette colors (`bg-green-600`, `text-slate-500`, …).
  - A lint check flags these in `apps/web/src`, with the illustrations' own token mapping as the
    single exception.
  - Charts use `--chart-1…5`.
- **Type:** `font-sans` (Inter) for everything, and `font-display` (Plus Jakarta Sans) for page
  titles, card numbers and the sign-in headline.
  - Sizes come from the fluid scale only.
  - Numbers in tables and cards use `tabular-nums`.
- **Corners and shadows:** as data-model §1. No other radii or shadows.

## 2. Breakpoints and layout

- **Widths:** the breakpoint names (`sm`, `md`, `lg`, `xl`, `desk`, `wide`) and the pattern table
  in data-model §3 are binding.
  - Every screen declares its pattern in `screens-inventory.ts`.
  - The page body never scrolls sideways. Only these may scroll sideways, each inside its own box:
    data tables, tab strips, chip strips, code blocks and the flow canvas.
- **Component width:**
  - Components that live in panes use container queries, not viewport breakpoints. This covers the
    composer toolbar, previews and stat cards.
  - Running text is capped at `65ch`.
  - Page content is capped at 1600 px, except panes and canvas screens.
- **Touch:** on touch layouts (< 1024 px), every interactive control is at least 44 × 44 px.
  - Icon buttons use a 44 px hit box, even when the icon is 20 px.
  - Hover-only actions (row actions, copy buttons) are always visible or in a "More" menu on touch.
- **Inputs:** 16 px text on phones; `type`, `inputMode` and `autoComplete` set for email, phone
  numbers, numbers, URLs and codes.
- **Long values:** truncate with `min-w-0` and `truncate`, or wrap (`break-words`). The full value
  is in a tooltip (pointer) or popover (tap), or on the detail screen.

## 3. Components (in `apps/web/src/components/ui`)

| Component | Contract |
|---|---|
| Button | Variants: primary, secondary, outline, ghost, danger, ai. Sizes: sm, md, lg, icon (icon ≥ 44 px on touch). Press scale 0.98 and a focus ring. A loading state keeps the width. |
| Card / StatCard | Surface with `--shadow-1`, lifting to `--shadow-2` on hover only when clickable. StatCard: label, a number (count-up), trend, link. |
| StatusBadge | Reads the status map (data-model §2). Never takes colors directly. |
| DataTable | Columns are declared once: `primary`, `secondary`, `meta`, `status`, `actions` roles. Table from `md`, cards below. Sticky first column when it scrolls. Empty, nothing-found and skeleton states built in. |
| PageHeader | Title (`font-display`), description, a primary action, other actions in a "More" menu below `sm`, optional sub-navigation chips. |
| Panes | Declared panes with min widths. How many show depends on the container. On phones, one pane shows, chosen by the URL (`?pane=`), so the back button works. |
| StickyActions | A form footer that stays in view on phones, above the keyboard (`interactive-widget=resizes-content`, 011). |
| Dialog / Sheet / FullScreenDialog | Dialogs: centred from `sm`; below `sm`, a bottom sheet (011) or full screen for large forms. Focus trapped, and Esc and the back button close them. |
| Tooltip / Popover | Radix. Every tooltip's content is also reachable by keyboard focus. Tooltips are not the only place for important information. |
| Skeleton / PageSkeleton | Shapes of the final content at the same size, marked `data-skeleton`. The shimmer stops with reduced motion. |
| EmptyState | Illustration, title, one-sentence purpose, and an action shown only with permission. Variants: empty, nothing-found (with "Clear filters"), error, no-access, offline. |
| Command palette | Ctrl/⌘ K and the top bar search. It lists the screens the member may open, plus a few actions. |
| Logo | The original mark and the company's `APP_NAME`. |

**Test hooks**: existing accessible names, labels and `data-testid`s stay. New hooks:
- `data-skeleton` on skeletons;
- `data-pattern` on the page root, matching the inventory;
- `data-pane` on panes.

## 4. Motion

- **Page changes:** React `<ViewTransition>` with a crossfade and an 8 px rise, `--dur-page`.
- **Lists:** stagger of 40 ms over the first 8 items, `--dur-base`.
- **Reveal-on-scroll:** used only on home, reports, guides and the design screen. It plays once and
  moves 12 px at most.
- **Count-up:** at most `--dur-max`; it starts when visible.
- **Live updates:** a 1.2 s background highlight. Content never moves while the member reads or
  types.
- **Allowed properties:** only transform and opacity are animated, plus color for highlights. Never
  width, height, top or left.
- **Reduced motion:** transform and layout animations are off and view transitions are none. Opacity
  fades of at most 150 ms may stay. Count-up shows the final value at once.

## 5. Imagery

- **Illustrations:** from `components/illustrations` only. They are original, use tokens, and carry
  `role="img"` and a `<title>`. Decorative copies use `aria-hidden`. Their float animation is at
  most 4 px and stops with reduced motion.
- **Logo and app icon:** the logo mark and the installed app's icon come from one original SVG
  source.
- **Not allowed:** stock photos, competitor imagery, and third-party illustration packs.

## 6. Accessibility (WCAG 2.2 AA)

- **Contrast:** 4.5:1 for text, and 3:1 for large text, icons and focus rings.
- **Keyboard and focus:**
  - a visible focus ring on every interactive element;
  - a skip link to the main content;
  - one `h1` per page;
  - landmarks: header, nav, main.
- **Charts:** each has a hidden data table.
- **Status:** status is never shown by color alone; the badge shows a label.
- **Flashing:** nothing flashes more than three times a second.

## 7. Originality (Principle II)

Every token value, illustration, icon choice, layout pattern, animation and line of wording comes
from this guide or the existing product. Before release, a reviewer compares the screenshots with
the public competitor notes and signs off SC-010.
