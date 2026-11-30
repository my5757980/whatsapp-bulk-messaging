# Tasks: Responsive, Professional Redesign of the Whole Platform

**Input**: Design documents from `/specs/012-responsive-redesign/`

**Prerequisites**:
- plan.md, spec.md, research.md (R1–R13) and data-model.md (tokens, status map, screen inventory,
  overview figures);
- contracts/overview-api.openapi.yaml and contracts/design-guide.md;
- quickstart.md.

**Tests**: Required (constitution Principle V). Each story starts with failing tests. The
foundational screen check (T012) is the shared failing gate for US1 and US2.

**Organization**: Grouped by user story. US1 and US2 change the same files, area by area. US1 makes
each area responsive with the shared primitives, and the identity arrives through those components.
US2 then sweeps for the identity guarantees.

US5 comes before US4. Both are P2, and the first-steps guide (US4) lives on the home page (US5).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on unfinished tasks).
- **[Story]**: US1–US6 from spec.md.
- Paths are from the repository root. Web routes are under `apps/web/src/app/(dashboard)/` unless
  shown otherwise.

---

## Phase 1: Setup

**Purpose**: dependencies, fonts, the tools and the test harness the redesign is measured with.

- [X] T001 Add the new dependencies with exact versions to `apps/web/package.json` and update the
  lockfile, using `npm install -w @wbm/web --save-exact` (R13):
  - `motion@14.14.0`, `recharts@3.10.1`, `@radix-ui/react-tooltip@1.4.1`,
    `@radix-ui/react-popover@1.3.1`, `cmdk@1.1.1`;
  - dev: `@axe-core/playwright@4.14.0`.
- [X] T002 [P] Add the self-hosted fonts in `apps/web/src/app/fonts/`:
  - `inter-latin-wght-normal.woff2` and `plus-jakarta-sans-latin-wght-normal.woff2`, taken with
    `npm pack` from `@fontsource-variable/inter@5.3.0` and
    `@fontsource-variable/plus-jakarta-sans@5.3.0` (not kept as dependencies);
  - their SIL OFL texts `OFL-Inter.txt` and `OFL-PlusJakartaSans.txt`;
  - a `README.md` naming the source and licence (R2).
- [X] T003 [P] Create the typed sample-data API in `tools/demo-api/server.ts`. It types its data
  with `apps/web/src/lib/types.ts`, `inbox-types.ts` and `session.ts`, and serves sign-in, overview,
  campaigns, live chat, contacts and phone app data. Add the root script `demo:api` to
  `package.json`. It must never be copied into Docker images (R12).
- [X] T004 [P] Create `tools/perf/web-bundle-budget.ts` and the root script `perf:web-bundle`:
  - it gzips each route's first-load JS from two `.next` build folders (main and branch);
  - a route fails if it grew by more than 25 KB gzip; the home page has its own budget (R12).
- [X] T005 [P] Create `tools/perf/web-vitals.ts` and the root script `perf:web-vitals`:
  - it starts `next start` against `tools/demo-api`;
  - it measures LCP, INP and CLS with Playwright, 4× CPU and fast-4G throttling, on sign-in, home,
    campaigns, live chat and phone chats;
  - it fails above the SC-005 budgets.
- [X] T006 Update `.github/workflows/ci.yml`:
  - a new `web-perf` job builds main in a git worktree and the branch, then runs `perf:web-bundle`
    and `perf:web-vitals`;
  - the `e2e-smoke` job uploads `apps/web/screens/` as the `screens` artifact;
  - add `apps/web/screens/` to `.gitignore`.
- [X] T007 [P] Add the `screens` project to `apps/web/playwright.config.ts`: Desktop Chrome,
  `testMatch: /screens.*\.spec\.ts/`, `dependencies: ['chromium', 'phone']`. Exclude `screens`
  specs from the `chromium` project.
- [X] T008 [P] Create `apps/web/e2e/screens-inventory.ts`. It lists every route of data-model §3
  with its pattern (A, L, D, F, W, P, C, H, G, X) and an id resolver for detail routes: an API
  lookup, or the first link of the list page.

---

## Phase 2: Foundational (blocks every story)

**Purpose**: tokens, fonts, the status map, motion, base components, layout primitives, the app
shell, and the screen check that proves every later phase.

### Tests first (write them; they must fail)

- [X] T009 [P] Write `apps/web/tests/design-contrast.test.ts`. It converts each text/background
  token pair of contracts/design-guide.md §1 and data-model §1 from OKLCH to sRGB and asserts the
  WCAG ratio: at least 4.5 for text, and 3 for large text and UI.
- [X] T010 [P] Write `apps/web/tests/status-map.test.ts`. It asserts that every value of the
  message, campaign, chat, drip, ad, date automation, payment, template, number quality and consent
  enums (from `@wbm/shared` and `apps/web/src/lib/types.ts`) has exactly one tone and label in
  `apps/web/src/lib/design/status.ts`.
- [X] T011 [P] Write `apps/web/tests/panes.test.ts` for `visiblePanes(width, panes, urlPane)` in
  `apps/web/src/lib/design/panes.ts`:
  - one pane on phones, chosen by `?pane=`;
  - two panes on tablets;
  - three from `xl`.
- [X] T012 [P] Write `apps/web/e2e/screens.spec.ts` (R12). For each route in
  `screens-inventory.ts`:
  1. Load it and wait until no `[data-skeleton]` is left.
  2. Resize through 320, 360, 390, 414, 768, 834, 1024, 1280, 1440, 1920 and 2560 px. Assert
     `scrollWidth ≤ innerWidth + 1`, and that no visible element ends outside the viewport unless
     it is inside a scroll box.
  3. Check touch areas of at least 44 px at 360 and 768.
  4. Run axe at 390 and 1280; there must be no serious or critical issues.
  5. Assert `data-pattern` equals the inventory, and no "Loading…" text.
  6. Save screenshots at 390, 1280 and 1920 to `apps/web/screens/`.

### Implementation

- [X] T013 Replace the tokens in `apps/web/src/app/globals.css` with the Lagoon & Ink tokens (R1,
  data-model §1):
  - the OKLCH colors and their `@theme` color mapping;
  - `--breakpoint-desk: 90rem` and `--breakpoint-wide: 120rem`;
  - the fluid type scale, radii, shadows, motion durations and easings;
  - the reduced-motion block and the view-transition keyframes;
  - the focus ring and the skip-link styles.
- [X] T014 Load the fonts in `apps/web/src/app/layout.tsx` with `next/font/local` (Inter as
  `--font-sans`, Plus Jakarta Sans as `--font-display`), and add the skip link and the
  `<main id="main">` landmark.
- [X] T015 [P] Create `apps/web/src/lib/design/status.ts` and
  `apps/web/src/components/ui/status-badge.tsx`, so T010 passes.
- [X] T016 [P] Create `apps/web/src/lib/design/panes.ts` and `apps/web/src/components/ui/panes.tsx`:
  container width plus `?pane=`, and the back button returns to the previous pane. T011 then passes.
- [X] T017 [P] Create the motion components in `apps/web/src/components/motion/` and mount
  `MotionProvider` in `apps/web/src/app/layout.tsx` (R7):

  | File | What it does |
  |---|---|
  | `motion-provider.tsx` | `LazyMotion` with `domAnimation`, and `MotionConfig reducedMotion="user"` |
  | `page-transition.tsx` | React `<ViewTransition>` |
  | `reveal.tsx` | `whileInView`, once |
  | `stagger.tsx` | 40 ms steps over the first 8 items |
  | `count-up.tsx` | at most 600 ms; the final value at once with reduced motion |

- [X] T018 Restyle the base components in `apps/web/src/components/ui/`, keeping props, roles and
  accessible names:
  - `button.tsx`: variants primary, secondary, outline, ghost, danger and ai; 44 px touch sizes;
    press scale;
  - `input.tsx`: 16 px on phones;
  - `tabs.tsx`: a strip that scrolls sideways inside itself;
  - `card.tsx`, `badge.tsx`, `native-select.tsx`, `select.tsx`, `table.tsx`, `dropdown-menu.tsx`,
    `form.tsx`, `label.tsx`, `toaster.tsx`.
- [X] T019 Update `apps/web/src/components/ui/dialog.tsx` and `sheet.tsx`:
  - a bottom sheet below `sm`, keeping 011 behaviour;
  - a full-screen variant for large forms;
  - focus trapped, and Esc and the back button close.
- [X] T020 [P] Create `apps/web/src/components/ui/tooltip.tsx` and `popover.tsx` (Radix), and
  `full-value.tsx`, which truncates a long value and keeps the full value one tap or focus away.
- [X] T021 [P] Create `apps/web/src/components/ui/skeleton.tsx`: skeleton shapes plus `PageSkeleton`
  for list, detail, panes, form and home, all marked `data-skeleton`, with the shimmer off under
  reduced motion.
- [X] T022 [P] Create `apps/web/src/components/ui/empty-state.tsx` with variants empty, nothing-found
  (with Clear filters), error, no-access and offline. Its action shows only with the permission.
- [X] T023 [P] Create `apps/web/src/components/ui/page-header.tsx` and `sub-nav.tsx`:
  - page header: title in `font-display`, description, primary action, the other actions in a
    "More" menu below `sm`;
  - sub-nav: a side list from `lg`, and a chip strip that scrolls sideways below it.
- [X] T024 [P] Create `apps/web/src/components/ui/sticky-actions.tsx` and `stat-card.tsx` (label,
  count-up number, trend and link).
- [X] T025 Create `apps/web/src/components/ui/data-table.tsx`:
  - column roles primary, secondary, meta, status and actions;
  - a table from `md`, in its own scroll box with a sticky first column;
  - cards below `md`;
  - built-in skeleton, empty and nothing-found states.
- [X] T026 [P] Create the original logo mark `apps/web/src/components/brand/logo.tsx`: a speech
  bubble with a rising wave, lagoon to iris, next to `APP_NAME`. Redraw the installed app's icon in
  `apps/web/src/app/app-icon/[size]/route.tsx` from the same mark (R8).
- [X] T027 [P] Draw the base illustrations in `apps/web/src/components/illustrations/`: generic
  empty, nothing found, not found, no access, offline and error.
  - Each uses token colors and has `role="img"` with a `<title>`.
  - Each floats at most 4 px, and stops with reduced motion.
- [X] T028 Build the app shell in `apps/web/src/components/shell/` and switch
  `apps/web/src/app/(dashboard)/layout.tsx` to it (R6):
  - `app-shell.tsx`;
  - `side-nav.tsx`, with groups from `apps/web/src/lib/design/nav.ts`, filtered by permissions, and
    an icon rail at `md`;
  - `mobile-drawer.tsx` below `md`;
  - `top-bar.tsx`: search, alerts bell, two-factor reminder and member menu;
  - `command-palette.tsx`: cmdk, Ctrl/⌘ K.

  Keep everything the layout does today: sign-out, the unread count, the message sound, inbox
  events, the assistant and the two-factor banner.
- [X] T029 Use the sub-nav in two places:
  - the settings menu in `apps/web/src/app/(dashboard)/settings/layout.tsx`;
  - the campaigns sub-links (retry rounds, API campaigns, chat links) in
    `apps/web/src/app/(dashboard)/campaigns/page.tsx`.
- [X] T030 [P] Create the designed error pages `apps/web/src/app/not-found.tsx` and
  `apps/web/src/app/error.tsx`, using the empty-state variants and illustrations.

**Checkpoint**: the foundation is ready. The screen check runs and lists every route that still
fails.

---

## Phase 3: User Story 1 - Every screen works on every screen size (Priority: P1) 🎯 MVP

**Goal**: all inventory routes work from 320 to 2560 px with the shared primitives, and the new look
arrives through them.

**Independent Test**: the `screens` project passes for every route at all 11 widths, and the
US1 e2e specs pass.

### Tests for User Story 1 (write first; they must fail)

- [X] T031 [P] [US1] Write `apps/web/e2e/responsive-us1-live-chat.spec.ts`:
  - at 360 px: list → chat → profile → back, one pane at a time, with every composer action
    reachable;
  - at 1280 px: the three panes fit and the composer actions wrap with no page overflow.
- [X] T032 [P] [US1] Write `apps/web/e2e/responsive-us1-lists.spec.ts`: the campaigns, contacts,
  payments and audit log lists show cards with key fields and actions at 390 px, and a contained
  table at 768 px.
- [X] T033 [P] [US1] Write `apps/web/e2e/responsive-us1-forms.spec.ts`, using the new campaign
  wizard and the template designer at 390 px:
  - one column;
  - the focused field stays in the visual viewport with the keyboard open;
  - the main buttons stay in reach;
  - rotating a tablet keeps the typed values and the position.

### Implementation for User Story 1

Each task also makes its inventory rows pass `screens.spec.ts`.

- [X] T034 [US1] Live chat:
  - `inbox/page.tsx` uses Panes (list, chat, profile);
  - `apps/web/src/components/inbox/composer.tsx` gets a container-query toolbar that wraps. This
    fixes the overflow seen at 1280–1600 px;
  - restyle `conversation-list.tsx`, `chat-view.tsx`, `chat-item-view.tsx` and `profile-panel.tsx`;
  - restyle the inbox dialogs: transfer, agent rules, payment request, product picker, media picker,
    template sender, form sender.
- [X] T035 [P] [US1] Live chat side screens:
  - `inbox/team/page.tsx`;
  - `settings/saved-replies/page.tsx`;
  - `settings/media-library/page.tsx`, as a responsive grid;
  - `settings/live-chat/page.tsx`, as a form with StickyActions.
- [X] T036 [US1] Campaigns:
  - `campaigns/page.tsx` with DataTable;
  - `campaigns/[id]/page.tsx` and `campaigns/[id]/report/page.tsx`;
  - `campaigns/new/page.tsx` with `apps/web/src/components/campaigns/wizard/*`, as a wizard with a
    preview pane;
  - `campaign-controls.tsx`, `retarget-dialog.tsx`, `retry-plan-form.tsx`,
    `retry-rounds-panel.tsx` and `click-results.tsx`.
- [X] T037 [P] [US1] Campaign extras:
  - `campaigns/retries`;
  - `campaigns/api` and `campaigns/api/[id]`;
  - `campaigns/chat-links`, `campaigns/chat-links/[id]` and `campaigns/chat-links/[id]/poster` (with
    a print view);
  - `tools/whatsapp-link`: panes for the form and the QR preview.
- [X] T038 [P] [US1] Templates:
  - `templates/page.tsx`, as a card grid;
  - `templates/new/page.tsx`: the designer and preview as panes, with
    `apps/web/src/components/templates/template-preview.tsx`, `kind-fields.tsx` and
    `guidelines-panel.tsx`;
  - `templates/[id]/page.tsx` and `templates/samples/page.tsx`.
- [X] T039 [US1] Contacts:
  - `contacts/page.tsx`: DataTable with the bulk actions bar and
    `apps/web/src/components/contacts/bulk-tags-dialog.tsx`;
  - `contacts/[id]/page.tsx`;
  - `contacts/import/page.tsx`, as a wizard;
  - `contacts/segments/page.tsx`;
  - `contacts/segments/[id]/page.tsx`: the builder as panes, with
    `apps/web/src/components/campaigns/audience-rule-builder.tsx`;
  - `settings/attributes`, `settings/global-attributes` and `settings/automatic-tags`.
- [X] T040 [US1] Flow builder: `flows/page.tsx` and `flows/[id]/page.tsx`, with
  `apps/web/src/components/flows/flow-editor.tsx` and `flow-canvas.tsx`.
  - The canvas is read-only with zoom on phones.
  - The step inspector is a sheet below `lg`, a panel from `lg`, and gains a mini-map on `wide`.
  - Restyle `trigger-panel.tsx`, `test-panel.tsx`, `versions-drawer.tsx`, `problems-panel.tsx`,
    `secrets-panel.tsx` and `analytics-overlay.tsx`.
  - The `steps/*` forms open in sheets.
- [X] T041 [P] [US1] Drips and automations:
  - `drips/page.tsx` and `drips/[id]/page.tsx`, with `apps/web/src/components/drips/*`;
  - `automations/page.tsx` and `automations/[id]/page.tsx`, with
    `apps/web/src/components/automations/automation-editor.tsx`;
  - `settings/keywords`, with `apps/web/src/components/settings/keyword-replies-card.tsx`.
- [X] T042 [P] [US1] AI:
  - `ai-agents/page.tsx`, as cards;
  - `ai-agents/[id]/page.tsx` with `apps/web/src/components/ai/agent-editor.tsx` and its tabs: the
    editor and the test chat as panes;
  - `ai-usage/page.tsx`;
  - `apps/web/src/components/ai/assistant-panel.tsx`, as a sheet on phones.
- [X] T043 [P] [US1] Ads:
  - `ads/page.tsx`;
  - `ads/new/page.tsx`: a wizard with a preview, with `apps/web/src/components/ads/ad-builder.tsx`;
  - `ads/[id]/page.tsx`, with `ad-results.tsx`, `ad-chats.tsx` and `ad-manage.tsx`;
  - `ads/connect/page.tsx`, with `ads-checks.tsx`;
  - `ads/audiences/page.tsx`;
  - `ads/lead-forms/page.tsx` and `ads/lead-forms/[id]/page.tsx` (panes).
- [X] T044 [P] [US1] Commerce:
  - `payments/page.tsx`, with `apps/web/src/components/payments/payments-summary.tsx`;
  - `payments/[id]`, `payments/gateway` and `payments/settings`;
  - `catalog/page.tsx` (panes);
  - `forms/page.tsx`, `forms/[id]/page.tsx` (builder and preview as panes) and
    `forms/[id]/answers/page.tsx`.
- [X] T045 [P] [US1] Integrations and numbers:
  - `integrations/stores` and `integrations/stores/[id]`;
  - `settings/webhooks` and `settings/webhooks/[id]`, with
    `apps/web/src/components/integrations/webhook-parts.tsx`;
  - `website-button` and `website-button/[id]` (panes with the live preview);
  - `settings/one-time-codes`;
  - `settings/numbers`;
  - `numbers/connect`, as a wizard, with `wizard-checks.tsx`;
  - `numbers/[id]/profile` and `numbers/guides/[guide]`;
  - `settings/rate-card`.
- [X] T046 [P] [US1] Team, security and account:
  - `settings/team`, `settings/security`, `settings/audit` and `settings/api-keys`;
  - `account/notifications`, with `apps/web/src/components/alerts/alert-preferences.tsx`;
  - `account/two-factor`, with `apps/web/src/components/auth/two-factor-parts.tsx`.
- [X] T047 [P] [US1] Reports and API messages:
  - `reports/page.tsx`: tab strips scroll sideways inside themselves, and charts and tables resize;
  - `api-messages/page.tsx`.
- [X] T048 [US1] Mark every page root with `data-pattern` from the inventory. Run `screens.spec.ts`
  in CI and fix the leftovers until 100% of inventory routes pass at the 11 widths (SC-001,
  SC-002).

**Checkpoint**: every screen works on every size (the MVP).

---

## Phase 4: User Story 2 - A professional visual identity of our own (Priority: P1)

**Goal**: one original look everywhere: tokens only, one status language, the logo, the sign-in
experience and the design guide.

**Independent Test**: the identity tests and e2e pass, and a review of every screen against the
design guide finds no old look.

### Tests for User Story 2 (write first; they must fail)

- [X] T049 [P] [US2] Write `apps/web/tests/design-tokens-only.test.ts`. It scans `apps/web/src` for:
  - raw `#hex`, `rgb()` and `oklch()` outside `globals.css` and `components/illustrations/`;
  - Tailwind palette classes such as `bg-green-600` and `text-slate-500`.

  It fails today on 17 files.
- [X] T050 [P] [US2] Write `apps/web/e2e/identity-us2.spec.ts`:
  - "Delivered" has the same tone and label on a campaign, in live chat and in a report;
  - the sign-in page and the app frame show `APP_NAME` with the logo mark;
  - buttons, inputs and badges have the same computed styles on two different screens.

### Implementation for User Story 2

- [X] T051 [US2] Replace raw colors with tokens across `apps/web/src` until T049 passes.
- [X] T052 [US2] Use `StatusBadge` for every status in every area:
  - it replaces `apps/web/src/components/flows/flow-status-badge.tsx` and
    `apps/web/src/components/ai/agent-status-badge.tsx`;
  - it replaces the per-page badges for campaigns, drips, ads, payments, templates, numbers,
    consent and chat states.
- [X] T053 [US2] Redesign sign-in and the invitation, in `apps/web/src/app/(auth)/login/page.tsx`
  and `apps/web/src/app/(auth)/invite/[token]/page.tsx`:
  - pattern A: a brand panel with the sign-in illustration, the logo and `APP_NAME`;
  - keep the labels, the 2FA steps, the ready-button guard and the 011 phone extras.
- [X] T054 [US2] Create the admin design guide screen `settings/design/page.tsx`, linked in the
  settings sub-nav, for `settings.manage`. It shows the tokens, type, components, status map,
  motion samples and illustrations.
- [X] T055 [US2] Write the originality notes in
  `specs/012-responsive-redesign/checklists/originality.md`: what each element comes from. The
  competitor is checked against the public notes in `docs/research/aisensy/` only (SC-010).

**Checkpoint**: one original identity across all screens.

---

## Phase 5: User Story 3 - Motion and feedback that feel alive (Priority: P2)

**Goal**: smooth page changes, entrances, reveals, count-ups, skeletons and gentle live highlights,
all off with reduced motion.

**Independent Test**: the motion unit and e2e tests pass, including the reduced-motion sweep of the
main flows.

### Tests for User Story 3 (write first; they must fail)

- [X] T056 [P] [US3] Write `apps/web/tests/motion.test.tsx`:
  - `CountUp` shows the final value at once with reduced motion;
  - `Stagger` delays only the first 8 items;
  - `Reveal` shows its children when `IntersectionObserver` is missing.
- [X] T057 [P] [US3] Write `apps/web/e2e/motion-us3.spec.ts`:
  - a page change ends within 400 ms and never blocks a click;
  - a skeleton is replaced with layout shift under 0.1 (PerformanceObserver);
  - with `reducedMotion: 'reduce'`, no transform animations run, and revealed elements keep their
    position across two samples 120 ms apart. Checked on sign-in, home, a campaign, live chat, a
    flow and the phone app;
  - a new chat message is highlighted, and the timeline does not scroll away from the reading
    position.

### Implementation for User Story 3

- [X] T058 [US3] Add `PageTransition` to `apps/web/src/app/(dashboard)/layout.tsx` and
  `apps/web/src/app/(mobile)/layout.tsx`, with the view-transition CSS from `globals.css`.
- [X] T059 [US3] Add motion in `apps/web/src/components/ui/*` and
  `apps/web/src/components/inbox/conversation-list.tsx`:
  - `Stagger` on DataTable cards and rows, the chat list, the template and agent card grids, and
    home cards;
  - `Reveal` on home, reports, guides and the design screen;
  - `CountUp` in `StatCard`.
- [X] T060 [US3] Replace every "Loading…" in `apps/web/src` with `PageSkeleton` or `Skeleton`
  variants, area by area. There are 82 files today. Done when `screens.spec.ts` finds none
  (SC-006).
- [X] T061 [US3] Highlight live updates with a 1.2 s color highlight, without moving content or the
  reading position:
  - new items in `apps/web/src/components/inbox/chat-view.tsx` and `chat-item-view.tsx`;
  - changed rows in `conversation-list.tsx`;
  - counters in `campaigns/[id]/page.tsx`.

**Checkpoint**: motion everywhere, and nothing moves with reduced motion.

---

## Phase 6: User Story 5 - Overview home page with key numbers and charts (Priority: P2)

**Goal**: a home page for computers and tablets with per-role sections, a today/7 days/30 days
switch and trend charts, whose totals match the detail pages.

**Independent Test**: the overview unit, integration, contract and home e2e tests pass for admin,
manager and agent.

### Tests for User Story 5 (write first; they must fail)

- [X] T062 [P] [US5] Write `apps/api/test/unit/overview/overview-range.spec.ts`: local day bounds for
  today, 7d and 30d in the company time zone (Asia/Dubai, and a zone with daylight saving time),
  with days oldest first and zero-filled.
- [X] T063 [P] [US5] Write `apps/api/test/integration/overview.int-spec.ts`:
  - with seeded data, totals equal the 009 overview report, the 002 chat counts, the 011 summary
    pieces, the 008 payments summary and the numbers table for the same range (SC-009);
  - an agent without `reports.view` or `payments.view` gets those sections absent;
  - full phone numbers never appear.
- [X] T064 [P] [US5] Write `apps/api/test/contract/overview.contract-spec.ts`: `GET /overview`
  ranges, and 422 for a bad range, against `contracts/overview-api.openapi.yaml`. Register the
  contract in `apps/api/test/contract/openapi-validator.ts`, and add it to
  `apps/api/test/integration/rbac.int-spec.ts`.
- [X] T065 [P] [US5] Write `apps/web/e2e/home-us5.spec.ts`:
  - admin, manager and agent see only their sections;
  - the cards match the campaigns, live chat and payments pages for the range;
  - at 390 px, cards stack and charts fit;
  - the period switch updates the numbers.

### Implementation for User Story 5

- [X] T066 [P] [US5] Add `packages/shared/src/overview.ts` (the `OverviewRange`, `Overview` and
  `FirstSteps` types and the range zod schema), exported from `packages/shared/src/index.ts`.
- [X] T067 [US5] Refactor `apps/api/src/modules/mobile/app-summary.service.ts` so its campaign,
  drip, ad and AI pieces take `{ from, to }` bounds. `GET /app/summary` keeps `today|7d` unchanged,
  and its tests still pass.
- [X] T068 [US5] Create `apps/api/src/modules/overview/overview.service.ts`. It composes the
  sections, filtered by permission (data-model §4), from:
  - `apps/api/src/modules/reports/overview-report.service.ts`;
  - the conversation counts in `apps/api/src/modules/inbox/conversations/conversations.service.ts`;
  - the 011 summary pieces;
  - the payments summary in `apps/api/src/modules/payments/reports/`;
  - the numbers.
- [X] T069 [US5] Create `apps/api/src/modules/overview/overview.controller.ts` (`GET /overview` with
  the range pipe) and `overview.module.ts`. Register them in `apps/api/src/app.module.ts`, exporting
  the needed services from their modules.
- [X] T070 [US5] Create the home page `apps/web/src/app/(dashboard)/page.tsx` and delete
  `apps/web/src/app/page.tsx`. Its components live in `apps/web/src/components/overview/`:
  - `overview-cards.tsx`: StatCard with count-up;
  - `trend-chart.tsx`: `next/dynamic` and recharts 3. Load the dataviz skill before writing chart
    code. Charts carry hidden data tables;
  - `numbers-health.tsx`;
  - `period-switch.tsx`.
- [X] T071 [US5] Land on the home page:
  - `landingPath()` in `apps/web/src/lib/app/install.ts` returns `/` for computers and tablets;
    phones and the installed app keep `/m`;
  - add "Home" to the side nav;
  - replace the 42 sign-in and invitation landing checks (`toHaveURL(/\/campaigns/)` in 37 e2e
    files) with a shared `expectLanded(page)` helper in `apps/web/e2e/growth-helpers.ts` and
    `apps/web/e2e/app-helpers.ts`.

**Checkpoint**: the home page is live and matches the detail pages.

---

## Phase 7: User Story 4 - Imagery, empty states and first steps (Priority: P2)

**Goal**: original illustrations, designed empty and nothing-found states, key moments, and the
first-steps guide on the home page.

**Independent Test**: the illustration unit test, the first-steps integration and contract cases,
and the empty-state e2e pass.

### Tests for User Story 4 (write first; they must fail)

- [X] T072 [P] [US4] Write `apps/web/tests/illustrations.test.tsx`: every illustration renders
  `role="img"` with a title; decorative copies are `aria-hidden`; none uses raw colors.
- [X] T073 [P] [US4] Write `apps/api/test/integration/first-steps.int-spec.ts`:
  - each step turns true when its data appears:
    - a connected number;
    - an approved template;
    - a contact;
    - a launched campaign or an API message;
    - a second member;
    - a member reply;
  - `done` is true when all are;
  - only `settings.manage` may read it; agents get 403.
- [X] T074 [P] [US4] Add `GET /overview/first-steps` cases to
  `apps/api/test/contract/overview.contract-spec.ts`.
- [X] T075 [P] [US4] Write `apps/web/e2e/empty-us4.spec.ts`:
  - list screens with no records show an illustration and purpose, and the action only with the
    permission;
  - a filter with no match shows "nothing found" with Clear filters;
  - a fresh-company admin sees the first-steps guide with step links, can hide it, and it is gone
    when done.

### Implementation for User Story 4

- [X] T076 [P] [US4] Draw the remaining illustrations in `apps/web/src/components/illustrations/`:
  sign-in, chats, campaigns, contacts, templates, flows, AI agents, payments, ads, reports, number
  connected, and first campaign sent.
- [X] T077 [US4] Use `EmptyState` on every list page under `apps/web/src/app/(dashboard)/` in the inventory, and the nothing-found state
  on every screen with search or filters. Work area by area: live chat, campaigns, templates,
  contacts, automation, AI, ads, commerce, integrations, settings.
- [X] T078 [US4] Show the key moments:
  - number connected, at the end of `numbers/connect/page.tsx`;
  - first campaign sent, in the campaign wizard's done step
    (`apps/web/src/components/campaigns/wizard/review-step.tsx`).
- [X] T079 [US4] Create `apps/api/src/modules/overview/first-steps.service.ts` and
  `GET /overview/first-steps` in `overview.controller.ts`, with `x-permission settings.manage`.
- [X] T080 [US4] Create `apps/web/src/components/overview/first-steps.tsx` on the home page:
  - each step with its status and link;
  - hiding is stored in `localStorage` as `wbm-first-steps-hidden-<userId>`;
  - it is gone when done.

**Checkpoint**: friendly empty states, key moments and first steps.

---

## Phase 8: User Story 6 - The phone app and public pages share the new look (Priority: P3)

**Goal**: the installed app, link pages, the QR poster and the website button's defaults follow the
guide, with their behaviour unchanged.

**Independent Test**: the link-page unit test and the public e2e pass, and the phone routes pass the
screen check.

### Tests for User Story 6 (write first; they must fail)

- [X] T081 [P] [US6] Write `apps/api/test/unit/links/link-page.spec.ts` for the link page HTML: it
  escapes its text, carries the identity (inline styles and the inline logo mark), and loads no
  external resources, so it stays within its CSP.
- [X] T082 [P] [US6] Write `apps/web/e2e/public-us6.spec.ts`:
  - the unknown and expired link pages match the identity and keep their wording;
  - the QR poster prints without the app frame (`emulateMedia` print);
  - the website button's default style uses the new palette, and a chosen color still wins;
  - the phone screens show the logo and tokens, and 011 behaviours stay (offline banner, drafts).

### Implementation for User Story 6

- [X] T083 [US6] Restyle the phone app with the tokens, `StatusBadge`, skeletons and motion:
  - `apps/web/src/components/mobile/shell.tsx`, `screen-header.tsx`, `offline-banner.tsx`,
    `updated-notice.tsx` and `install-help.tsx`;
  - `chats/*`, `contacts/*`, `results/*`, `broadcast/*` and `more/*`;
  - `apps/web/src/app/(mobile)/m/offline/page.tsx`.
- [X] T084 [P] [US6] Restyle the link page template `page()` in
  `apps/api/src/modules/growth/links/link-redirect.service.ts`: an inline palette and an inline logo
  SVG, still safe under its CSP.
- [X] T085 [P] [US6] Add print styles for `campaigns/chat-links/[id]/poster/page.tsx` and the
  reports page: no app frame and no motion when printing.
- [X] T086 [P] [US6] Update the website chat button's default colors and corners in the widget
  source built by `apps/api/scripts/build-widget.mjs`. The colors companies choose still apply.

**Checkpoint**: every surface shares the identity.

---

## Phase 9: Polish & Cross-Cutting Concerns

- [X] T087 Run the full `screens` project (`apps/web/e2e/screens.spec.ts`) in CI and fix every remaining overflow, touch, axe or
  pattern failure (SC-001–SC-003).
- [X] T088 [P] Make the `web-perf` job (`.github/workflows/ci.yml`, `tools/perf/`) pass and record its results (SC-005, FR-034):
  - each route's first-load JS within +25 KB, and the home page within its own budget;
  - LCP ≤ 2.5 s, INP ≤ 200 ms and CLS < 0.1.
- [X] T089 [P] Add a "Design and responsiveness" section to `README.md`: the identity, the layout
  primitives, the screen check, and the demo API preview. Update
  `specs/012-responsive-redesign/quickstart.md` to match.
- [X] T090 Write `specs/012-responsive-redesign/checklists/release.md`:
  - the gates and the CI rounds;
  - the product owner's review of the `screens` artifact;
  - real-device checks;
  - the team review (SC-007);
  - the originality sign-off (SC-010).
- [X] T091 Remove components the redesign replaced, such as `apps/web/src/components/flows/flow-status-badge.tsx` and `apps/web/src/components/ai/agent-status-badge.tsx`, and
  confirm that every existing e2e spec passes with only selector and landing changes (SC-008).

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)**: none.
- **Foundational (Phase 2)**: depends on Setup and blocks every story.
- **US1 (Phase 3)**: depends on Foundational. It is the MVP, and the area tasks T034–T047 can be
  split across batches.
- **US2 (Phase 4)**: depends on US1's area restyles, because it sweeps what they left.
- **US3 (Phase 5)**: depends on Foundational's motion components. It can start once the US1 areas
  it touches are done.
- **US5 (Phase 6)**: depends on Foundational (StatCard, motion). The API tasks T062–T069 are
  independent of the web work.
- **US4 (Phase 7)**: depends on US5 for the first-steps guide's home placement; T076–T078 can start
  after Foundational.
- **US6 (Phase 8)**: depends on Foundational. T084–T086 are independent of the other stories.
- **Polish (Phase 9)**: after the stories in scope.

### Within each story

- Tests are written first and fail.
- Order of work:
  - shared types, then services, then routes, then pages;
  - each area restyle finishes with its rows passing the screen check.

## Parallel Example: User Story 1

```text
# After T034 (live chat) shows the pattern, the area restyles run in parallel (different files):
T035 Live chat side screens        T037 Campaign extras        T038 Templates
T041 Drips and automations         T042 AI                     T043 Ads
T044 Commerce                      T045 Integrations/numbers   T046 Team/security/account
T047 Reports and API messages
```

## Parallel Example: User Story 5

```text
T062 overview-range unit test   T063 overview integration test   T064 contract test   T065 home e2e
T066 shared overview types (then T067 → T068 → T069 in order)
```

## Implementation Strategy

### Delivery in batches (one push and one CI round each, plan.md "Delivery strategy")

| Batch | Contents |
|---|---|
| 1 | Setup + Foundational (T001–T030). The screen check runs and is red for the areas. |
| 2 | US1 live chat, campaigns, templates and contacts (T031–T039). Includes the live chat overflow fix. |
| 3 | US1 remaining areas and full screen-check green (T040–T048), plus US2 (T049–T055). |
| 4 | US3 motion and skeletons (T056–T061), and US5 home and overview (T062–T071). |
| 5 | US4 imagery, empty states and first steps (T072–T080), US6 phone and public (T081–T086), and Polish (T087–T091). |

Tasks are marked [X] only after CI confirms them.

### MVP

US1 is the MVP: every screen works on every size, with the new components. US2 completes the look.

## Notes

- Keep every accessible name, label and `data-testid` that the existing 93 e2e specs use. Only
  selectors that read changed markup, and the landing URL, may change (SC-008).
- Nothing is copied from competitors (Principle II); the originality notes (T055) are reviewed
  before release.
- The development PC has 3.9 GB of RAM:
  - visual checks run in CI;
  - `tools/demo-api` gives a local preview without Docker.
