# Research: Responsive, Professional Redesign of the Whole Platform

**Feature**: 012-responsive-redesign | **Date**: 2026-11-30

Each decision gives what was chosen, why, and what else was weighed. These sources were checked
on 2026-11-30:
- the Next.js 16 guides bundled in `node_modules/next/dist/docs/` (fonts, view transitions);
- Motion's documentation (LazyMotion, MotionConfig, scroll animations);
- the npm registry (versions, release dates, React peer ranges).

## R1. The identity: "Lagoon & Ink"

**Decision**: An original palette in OKLCH tokens. Approximate sRGB values are shown for review;
the token file is the source of truth.

| Role | Token | OKLCH | ≈ sRGB | Use |
|---|---|---|---|---|
| Ink (chrome) | `--ink` | 0.22 0.035 255 | #141e2e | side menu, top of sign-in, dark surfaces |
| Ink text | `--ink-foreground` | 0.96 0.01 255 | #eef1f6 | text on ink |
| Lagoon (primary) | `--primary` | 0.52 0.11 175 | #0c7a68 | main buttons, links, focus ring (white text ≥ 4.5:1) |
| Lagoon light | `--primary-soft` | 0.96 0.03 172 | #e3f6f0 | selected rows, active nav, soft badges |
| Lagoon bright | `--primary-bright` | 0.70 0.13 170 | #2fb89a | illustrations, chart series 1, highlights (non-text) |
| Coral | `--coral` (`--accent` stays the soft hover surface of the shadcn names) | 0.70 0.16 35 | #ef7d5b | illustrations, new and unread markers (with dark text), chart series 2 |
| Iris (AI) | `--ai` | 0.56 0.17 285 | #6c5ad9 | AI agent, assistant and AI usage surfaces (white text ≥ 4.5:1) |
| Background | `--background` | 0.985 0.004 255 | #f8f9fb | app background |
| Surface | `--card` | 1 0 0 | #ffffff | cards, panels |
| Muted | `--muted` | 0.965 0.006 255 | #f1f3f6 | table heads, inputs, chips |
| Border | `--border` | 0.91 0.008 255 | #e1e5eb | lines |
| Text | `--foreground` | 0.20 0.02 255 | #1b2330 | body text |
| Muted text | `--muted-foreground` | 0.50 0.02 255 | #5d6878 | secondary text (≥ 4.5:1 on surface and background) |
| Success | `--success` | 0.55 0.13 150 | #2a8a52 | delivered, paid, active (text-safe) |
| Warning | `--warning` | 0.78 0.14 80 | #e8b04a | badges with dark text; `--warning-text` 0.50 0.10 70 for text |
| Danger | `--danger` | 0.55 0.20 25 | #c8382f | failed, errors, destructive actions |
| Info | `--info` | 0.55 0.13 245 | #2f6fb8 | read, information |

- **Concept**: a calm, deep ink frame (trust, focus) around light work surfaces. One confident
  lagoon green-teal for actions; it nods to messaging without using a messenger's own green. A warm
  coral marks newness and people, and an iris violet marks anything AI.
- **Contrast**: the pairs above are chosen for WCAG AA. A unit test converts each text/background
  pair from OKLCH and asserts the ratio: 4.5:1 for text, 3:1 for large text and UI parts.
- **Charts**: series colors come from the dataviz skill's validated categorical palette, mapped onto
  lagoon, coral, iris, info and a neutral. The skill is loaded before chart code is written.

**Alternatives considered**:
- Keeping the current tokens with new accents: still plain, the product owner's main complaint.
- An indigo SaaS palette: generic.
- A WhatsApp-green identity: too close to Meta's brand, and to the competitor's likely choices.

## R2. Typography

**Decision**:
- **Fonts:** **Inter** (variable) for text and UI, **Plus Jakarta Sans** (variable) for headings and
  display numbers.
- **Loading:** self-hosted through `next/font/local`, with the latin woff2 files and their SIL OFL
  1.1 licences committed under `apps/web/src/app/fonts/`. This gives no network at build or run
  time, no layout shift (`next/font` sizes the fallback) and `font-display: swap`.
- **Scale** (fluid with `clamp()`):

  | Style | Size |
  |---|---|
  | display | 1.75–2.5rem |
  | h1 | 1.5–2rem |
  | h2 | 1.25rem |
  | h3 | 1.0625rem |
  | body | 0.9375rem (1rem on phones) |
  | small | 0.8125rem |

- **Inputs** use 16 px on phones, so iOS Safari does not zoom on focus.
- **Numbers** use tabular figures in tables and cards.

**Alternatives considered**:
- `next/font/google`: needs internet during `next build`, which the company's own build server may
  not have.
- System fonts only: does not reach the professional look asked for.

## R3. One status map

**Decision**: `apps/web/src/lib/design/status.ts` maps every status of every feature to one tone
(success, info, warning, danger, neutral, ai) and one label. `StatusBadge` renders it everywhere.
The statuses covered:
- message: queued, sent, delivered, read, failed, expired;
- campaign, drip, ad and automation states;
- chat states;
- payment states;
- template approval;
- number quality;
- consent.

A unit test asserts that every value of the shared enums and the web types has an entry (FR-015).

**Alternatives considered**: per-page badge colors, which is what caused today's inconsistency.

## R4. Breakpoints, container queries and fluid sizes

**Decision**: Tailwind 4 breakpoints:

| Name | Width | Range in the spec |
|---|---|---|
| `sm` | 640 px | large phones |
| `md` | 768 px | tablets |
| `lg` | 1024 px | laptops |
| `xl` | 1280 px | (kept, for three-pane chat) |
| `desk` | 1440 px (new) | desktops |
| `wide` | 1920 px (new) | large monitors |

- **Container queries** (`@container`) for components that sit in panes of different widths:
  - the chat composer toolbar;
  - template, form and ad previews;
  - stat cards.

  This fixes the live chat overflow at its root: the composer's actions wrap by the width of
  their own pane, not the window.
- **Wide screens:** page content gets a max width of 1600 px, except multi-pane and canvas screens,
  which use the full width. On `wide`, list pages add side panels where they already have filters.

**Alternatives considered**: only viewport breakpoints. These fail for panes: the composer is
narrow inside a wide window.

## R5. Layout primitives used by every page

**Decision**: a small set of layout primitives that every page uses:

| Primitive | What it does |
|---|---|
| **AppShell** | Side menu, top bar and content area. Owns scroll, so the page body never scrolls sideways. |
| **PageHeader** | Title, description and actions. On phones, the actions after the main one fold into a "More" menu. |
| **DataTable** | Takes the column list once. On `md` and wider it renders a table, scrolling in its own box with a sticky first column when needed. Below `md` it renders cards from the same columns (primary, secondary, meta, status, actions), so screens do not need two layouts. |
| **Panes** | Multi-pane screens declare their panes: live chat (list, chat, profile), flow builder (canvas, inspector), template, form and ad designers (form, preview), segment builder, catalog. At each width, Panes decides how many show; on phones it shows one at a time, with back navigation tied to the URL so the phone back button works. |
| **StickyActions** | A form's main buttons stay in view on phones. |
| **Sheet / FullScreenDialog** | Bottom sheets for small dialogs on phones (already 011), full-screen dialogs for large forms. |

**Alternatives considered**:
- Restyling each page by hand: 78 one-off layouts would drift.
- A heavy UI kit: it would clash with the existing Radix and Tailwind components and with Principle VII.

## R6. Navigation

**Decision**:
- **Side menu groups:**
  - Home;
  - Conversations: live chat, team view;
  - Campaigns: campaigns, drips, API campaigns, retry rounds, chat links;
  - Automation: flows, date automations, AI agents, keyword replies;
  - Audience: contacts, segments;
  - Content: templates, forms, catalog, media library;
  - Growth: ads, payments, website button, link generator, stores;
  - Insights: reports, AI usage, API messages;
  - Settings, kept at the bottom.
- **Permissions:** only the items the member's permissions allow are shown, as today.
- **By width:**
  - full menu from `lg`;
  - an icon rail with tooltips at `md`;
  - a drawer opened from the top bar below `md`.
- **Top bar:** page title on phones; search (the command palette); alerts; two-factor reminder;
  member menu.
- **Command palette** (`cmdk`, Ctrl/⌘ K): every screen the member may open, plus a few actions such
  as "New campaign".

**Alternatives considered**:
- A bottom tab bar on phone browsers: the installed phone app (011) already has one. The dashboard
  on a phone browser keeps the drawer, so all sections stay reachable.

## R7. Motion

**Decision**:
- **Page changes:** React 19.3 `<ViewTransition>` in the dashboard layout. Next.js 16 supports it
  with no configuration (bundled guide). It gives a crossfade plus an 8 px rise via
  `::view-transition-*` CSS, at 260 ms. Browsers without the View Transitions API change instantly.
- **Lists, reveal-on-scroll, count-up and presence:** `motion` 14 with `LazyMotion` +
  `domAnimation` and the `m` component from `motion/react-m`:
  - about 5 KB, plus about 15 KB of features loaded once;
  - stagger of 40 ms over at most 8 items, then the rest at once;
  - `whileInView` with `viewport={{ once: true }}` for reveals;
  - a count-up of at most 600 ms.
- **Micro-interactions** in CSS:
  - hover lift of 1 px with a shadow;
  - press scale 0.98;
  - focus ring;
  - `transition` of 150 ms on transform, opacity and color only.
- **Reduced motion:** `MotionConfig reducedMotion="user"` turns off transform and layout animations
  but keeps opacity. A reduced-motion CSS block sets view transitions and CSS transforms to none.
  Count-up shows the final number at once. Live updates get a color highlight only.
- **Durations:**

  | Kind | Duration |
  |---|---|
  | fast | 150 ms |
  | base | 220 ms |
  | page | 260 ms |
  | max | 600 ms |

  Easings: `cubic-bezier(0.22, 1, 0.36, 1)` in, and `cubic-bezier(0.4, 0, 0.2, 1)` standard.

**Alternatives considered**:
- Motion for page changes: it would need to hold the old route mounted, and React's
  `<ViewTransition>` does that natively.
- GSAP: heavy, with commercial licence terms to check, and more than needed.
- CSS only: no exit animations and no simple reveals.

**Revised during implementation (2026-11-30)**: the `web-perf` budget (FR-034, +25 KB per route)
decided it. With Motion on the home page, `/` was 40 KB over main, and the shared Radix tooltip
provider added nested copies of Radix internals to every route. What ships instead:
- **Stagger:** the CSS `rise` keyframes under `motion-safe:`, delayed by `staggerStyle(index)` (40 ms
  over at most 8 items), on list rows, cards, the chat list and `StaggerItem`.
- **Reveal:** an `IntersectionObserver` and two CSS classes (`data-reveal`), shown at once without the
  observer, with reduced motion and when printing.
- **Count-up:** `requestAnimationFrame`, at most 600 ms, the final number at once with reduced motion.
- **Live updates:** `LiveHighlight`, a 1.2 s wash behind the content that never moves it.
- **Tooltips and the More menu:** small components of our own (a portal label after 300 ms or on focus,
  and a disclosure), instead of the Radix tooltip and popover.
- `motion` and `@radix-ui/react-popover` stay in `package.json` but no screen imports them; they can be
  removed with the next dependency update. The durations, easings and reduced-motion rules above are
  unchanged.

## R8. Imagery and the logo mark

**Decision**:
- **Illustration set:** an original set of SVG illustrations, written as React components in
  `components/illustrations/`. They use the palette through CSS variables, so they follow the
  tokens.
  - Style: soft geometric shapes, chat bubbles, phones, cards and charts.
  - Every illustration has `role="img"` and a `<title>`.
  - Movement is a gentle float of at most 4 px, which stops with reduced motion.
- **Set:** about 16 illustrations:
  - sign-in;
  - empty states: chats, campaigns, contacts, templates, flows, AI agents, payments, ads, reports,
    a generic one;
  - nothing found;
  - moments: number connected, first campaign sent;
  - errors: not found, no access, offline, something went wrong.
- **Logo mark:** an original SVG of a rounded speech bubble with a rising wave inside, in
  lagoon-to-iris. Next to it, the company's name from `APP_NAME`. The installed app's icon (011
  `app-icon`) is redrawn from the same mark.

**Alternatives considered**:
- Free illustration libraries: generic, and some licences limit use in a product.
- Photos: heavy, and they rarely fit a work tool.

## R9. Loading, empty and error states

**Decision**:
- **Skeletons:** `Skeleton` primitives (line, block, avatar, table row, card, chat bubble) and one
  `<PageSkeleton variant>` per layout type: list, detail, panes, form, home. A shimmer runs at
  1.2 s, and is static with reduced motion. Skeletons keep the final layout's size, so layout shift
  stays at zero.
- **Empty states:** `EmptyState` takes an illustration, title, purpose and action. The action shows
  only when the member's permissions allow it.
- **Nothing found:** a separate state with "Clear filters".
- **Error pages:** `not-found.tsx` and `error.tsx` give a designed not found page and a generic
  error page; offline and no-access states use the same component. The phrase "Loading…" is removed
  from every screen (SC-006). A test searches the rendered screens for it.

## R10. The overview home page

**Decision**:
- **Route:** `app/(dashboard)/page.tsx` becomes Home, and the old `app/page.tsx` redirect is
  removed. `landingPath()` (011) sends computers and tablets to `/`. The installed app and phone
  widths keep `/m`.
- **Endpoint:** a new read-only `GET /api/overview?range=today|7d|30d`, any signed-in member.
  The server composes it from the services the detail pages already use, so the totals match by
  construction (SC-009):

  | Section | Built from | Permission |
  |---|---|---|
  | messages, with daily series | the 009 report service (sent, delivered, read, replied, failed, daily `days`) | `reports.view` |
  | live chat counts | 002 conversation counts (open, waiting, taken) | `inbox.view` |
  | campaigns, drips and ads | the 011 summary service; its bounds code takes a date range internally, so 30 days works and the public `/app/summary` is unchanged | `campaigns.view` (as `/app/summary`) |
  | AI agents | the same 011 summary pieces (turns, replies, hand-overs) | `ai.manage` (as the 011 summary's AI section) |
  | payments | the 008 payments summary | `payments.view` |
  | numbers (tier and quality) | the 001 numbers | `numbers.view` |

  Sections the member may not see are left out, not zeroed. Dates are local days in the company's
  time zone, with the existing `dayInZone` and `reportRangeBounds` helpers.
- **Charts:** `recharts` 3, lazily imported only by the home page. An area chart shows sent,
  delivered and read per day; bars show replies.
- **Accessibility:** each chart has a visually hidden table of its numbers, and charts follow the
  dataviz skill.

**Alternatives considered**:
- Calling five existing endpoints from the browser: more requests, different time zone handling,
  and permission errors to handle on the page.
- Adding 30 days to `/app/summary`: it would change an existing API (FR-033).

## R11. The first-steps guide

**Decision**:
- **Endpoint:** `GET /api/overview/first-steps` (`settings.manage`) returns each step's done state,
  worked out from existing tables:

  | Step | Done when |
  |---|---|
  | numberConnected | a number has status connected |
  | templateApproved | an approved template exists |
  | contactsAdded | at least one contact |
  | campaignSent | a campaign was launched, or an API message was sent |
  | teamInvited | more than one member |
  | chatReplied | a member reply exists in live chat |

- **Hiding the guide:** stored in `localStorage` per member (`wbm-first-steps-hidden-<userId>`).
  There is no schema change; the spec allows a per-member choice.
- **When it disappears:** when all steps are done.

## R12. Proving it: the screen check, accessibility, motion and performance

**Decision**:
- **`screens` Playwright project.** It is a desktop Chrome base and runs after the `chromium` and
  `phone` projects (`dependencies`), so their data exists.
  - **Inventory:** `e2e/screens-inventory.ts` lists every route. Detail routes find their ids
    through the API or the first link of their list page.
  - **Per screen:**
    1. Load it once and wait until no skeleton is left.
    2. Resize through 320, 360, 390, 414, 768, 834, 1024, 1280, 1440, 1920 and 2560 px. At each
       width, check `documentElement.scrollWidth ≤ innerWidth + 1`, and that no visible element
       ends outside the viewport unless it is inside a scroll box.
    3. At 360 and 768 px, check that every visible interactive element is at least 44 × 44 px.
       Inline links inside sentences are exempt, as in WCAG.
    4. Run axe at 390 and 1280 px; there must be no serious or critical issues.
    5. Take screenshots at 390, 1280 and 1920 px for the product owner. They are uploaded as the
       `screens` CI artifact.
- **Reduced motion:** `emulateMedia({ reducedMotion: 'reduce' })` on sign-in, home, campaign, live
  chat, flow and the phone app.
  - No running CSS or Web Animations with transform keyframes.
  - Revealed elements keep the same position across two samples 120 ms apart.
- **Performance:**
  - **Bundle budget:** `tools/perf/web-bundle-budget.ts` reads the production build's per-route
    first-load JS. It fails if a route grows by more than 25 KB gzip over
    `tools/perf/web-bundle-baseline.json`, which is captured from main before the redesign. The
    home page has its own entry.
  - **Web vitals:** `tools/perf/web-vitals.ts` starts the production build against `tools/demo-api`
    (typed sample data, no database). It measures LCP, CLS and INP on sign-in, home, campaigns, live
    chat and the phone chats, with 4× CPU and fast-4G throttling, against the SC-005 budgets. It
    runs as a CI job on the pull request.
- **Existing e2e:** the redesign keeps every accessible name, label and `data-testid`. Two things
  change in tests:
  - the post-sign-in landing URL: helpers expect `/` instead of `/campaigns`;
  - phone-width tables now show cards. The phone specs use `/m`, so they are unaffected.

**Alternatives considered**:
- Lighthouse CI: heavier and slower, and it measures one page per run.
- A visual-diff service: needs an external account, and the screenshots plus human review are
  enough for a one-time redesign.

## R13. New dependencies and versions

| Package | Version | Released | React peer | Use |
|---|---|---|---|---|
| `motion` | 14.14.0 | 2026-11-13 | ^18 ‖ ^19 | lists, reveal, count-up, presence |
| `recharts` | 3.10.1 | 2026-07-25 | 16.8–19 | home charts (lazy) |
| `@radix-ui/react-tooltip` | 1.4.1 | 2026-10-14 | 16.8–19 | tooltips, icon rail labels |
| `@radix-ui/react-popover` | 1.3.1 | 2026-10-14 | 16.8–19 | filters, full values |
| `cmdk` | 1.1.1 | 2025-08-27 | ^18 ‖ ^19 | command palette |
| `@axe-core/playwright` (dev) | 4.14.0 | 2026-10-15 | – | WCAG checks |
| Inter, Plus Jakarta Sans (font files) | Fontsource 5.3.0 builds | 2026-07-19 | – | local fonts under SIL OFL 1.1 |

Each is the newest stable release that is at least two weeks old on 2026-11-30, for supply-chain
safety. The font files are copied once into the repository with their licences; no font package
stays as a dependency.

## Open points for the owner (not blocking)

- The logo mark and palette are original. If the company later wants its own logo, the plan's
  `brand/` component makes swapping it a one-file change.
- The design guide screen (`/settings/design`) is for admins; it documents the tokens and components
  for future screens.
