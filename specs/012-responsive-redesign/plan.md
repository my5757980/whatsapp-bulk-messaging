# Implementation Plan: Responsive, Professional Redesign of the Whole Platform

**Branch**: `012-responsive-redesign` | **Date**: 2026-11-30 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/012-responsive-redesign/spec.md`

## Summary

Give every screen of the platform (78 web routes, the 011 phone screens and the public pages) an
original, professional identity, and make each one work from 320 px to 2560 px and wider.

The redesign changes the presentation layer only. Features keep their behaviour, permissions and
APIs. The only additions are read-only figures for a new overview home page and the first-steps
guide.

**Technical approach** (see research.md):
- **Identity — "Lagoon & Ink":**
  - an original palette in OKLCH design tokens on Tailwind 4's `@theme`: deep ink chrome, a lagoon
    teal-green for actions, a warm coral accent, and an iris violet for AI;
  - Inter for text and Plus Jakarta Sans for headings, self-hosted as local variable fonts (SIL OFL),
    so builds need no internet;
  - one status map, so each status has one color and label everywhere (R1, R2, R3).
- **Responsive system:**
  - Tailwind breakpoints aligned with the spec's ranges, plus two new ones: `desk` at 1440 px and
    `wide` at 1920 px;
  - container queries for components that live in panes of different widths;
  - fluid type with `clamp()`;
  - a few layout primitives used by every page: the app shell, page header, responsive data table
    (cards on phones), multi-pane layout, sticky action bar, and dialogs that become sheets or full
    screens (R4, R5).
- **Navigation:**
  - a grouped side menu: full on desktops, an icon rail on tablets and laptops, a drawer on phones;
  - a command palette (Ctrl/⌘ K) for jumping to any screen (R6).
- **Motion:**
  - React 19.3's `<ViewTransition>` (native View Transitions, no configuration in Next.js 16) for
    page changes;
  - `motion` 14 through `LazyMotion` and `m` for staggered lists, reveal-on-scroll and count-up;
  - CSS for hover and press;
  - `MotionConfig reducedMotion="user"` plus a reduced-motion CSS layer to stop all movement (R7).
- **Imagery:**
  - an original set of SVG illustrations, drawn as React components in the identity's colors with
    titles for screen readers;
  - an original logo mark, with the company's name from `APP_NAME` (R8).
- **Loading and empty states:**
  - skeleton components shaped like each content type;
  - an empty-state component with an illustration, purpose and next action, and a distinct
    "nothing found" state (R9).
- **Overview home page:**
  - the dashboard's `/` becomes the home page;
  - a new read-only `GET /api/overview?range=today|7d|30d`, built from the existing services
    (011 quick views, 001 message totals and the 009 replied rule, 002 chat counts, 008 payments,
    001 number tier and quality), returns only the sections the member's role may see;
  - charts with `recharts` 3, loaded only on that page;
  - `GET /api/overview/first-steps` works out the first-steps guide from existing data, and hiding
    the guide is remembered per member on the device (R10, R11).
- **Proof:**
  - a new Playwright `screens` project visits every route after the other e2e projects, with their
    data. For each route it checks:
    - no page-level horizontal overflow at 11 widths;
    - touch areas on phone widths;
    - axe serious and critical issues;
    - movement with reduced motion.
  - It saves screenshots at three widths for the product owner;
  - a bundle budget and a web-vitals check run on the production build, with a small typed
    sample-data API (`tools/demo-api`) that also lets low-memory PCs preview the UI without
    Docker (R12).

## Technical Context

**Language/Version**: TypeScript 6.0 on Node.js 26 LTS (unchanged)

**Primary Dependencies**: Next.js 16.4 and React 19.3 (with `<ViewTransition>`), Tailwind CSS 4.3,
Radix UI, lucide-react and TanStack Query 5 (all existing). New:
- `motion` 14.14.0;
- `recharts` 3.10.1;
- `@radix-ui/react-tooltip` 1.4.1 and `@radix-ui/react-popover` 1.3.1;
- `cmdk` 1.1.1;
- dev only: `@axe-core/playwright` 4.14.0.

Each is the newest release at least two weeks old, and each supports React 19 (R13).

**Storage**: No schema change. The overview reads existing tables. Hiding the first-steps guide is
stored per member in the browser (`localStorage`).

**Testing**:
- Vitest:
  - web: token contrast, the status map, the illustrations' accessible titles, pane rules, motion
    helpers;
  - api: overview date buckets.
- Integration: the overview figures match the detail pages per role and period, and first-steps.
- Contract: `overview-api.openapi.yaml`.
- Playwright:
  - the new `screens` project: overflow, touch areas, axe, reduced motion, screenshots;
  - home page e2e per role;
  - every existing spec, with only selectors and the landing URL updated.
- Perf: bundle budget and web vitals on the production build.

**Target Platform**: The latest two versions of Chrome, Edge, Firefox and Safari; iOS Safari 16.4
and newer; Chrome and Samsung Internet on Android. View Transitions are a progressive enhancement,
so browsers without them change pages instantly.

**Project Type**: Web application. Mostly `apps/web`, plus one small read-only module in `apps/api`
and shared types in `packages/shared`.

**Performance Goals**:
- Main content within 2.5 s, input response within 200 ms, layout shift under 0.1 (SC-005).
- Every route's first-load JS within +25 KB gzip of its pre-redesign baseline. The home page has its
  own budget, with charts loaded lazily.
- Animations use only transform and opacity, at 60 fps.

**Constraints**:
- No behaviour, permission or API change (FR-033).
- Keep every accessible name, label and `data-testid` that tests use.
- WCAG 2.2 AA.
- No network at build time: fonts are local.
- Nothing from competitors (Principle II).
- The development PC has 3.9 GB of RAM: visual checks run in CI, with the sample-data API for local
  previews.

**Scale/Scope**: 78 web routes, 11 phone screens, 4 public or printable pages and 4 new screens:
home, first steps, the design guide, and error pages. Every screen is checked at 11 widths.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | How this plan complies |
|---|---|
| I. Official WhatsApp Cloud API & policy | No sending path changes. The overview only reads totals. |
| II. Original product, no copying | The identity (palette, fonts, logo mark, illustrations, motion) is defined here from our own concept (R1, R8). The competitor sets the quality bar only; nothing of theirs is looked at during design work beyond the public notes already in `docs/research/aisensy/`. Fonts are SIL OFL and icons are lucide (ISC). A reviewer checks for copying before release (SC-010). |
| III. Security & privacy by default | Same authentication, roles and CSRF. The overview filters sections by the member's permissions on the server, and masked roles see no full numbers. The sample-data API is a dev and CI tool only, never built into the images, and it holds no real data. |
| IV. Reliable bulk messaging | Untouched. |
| V. Test-first | The `screens` check, contrast and status-map unit tests, overview integration and contract tests, and home page e2e are written first and fail first. The existing 93 e2e specs guard behaviour. |
| VI. Observability | The overview endpoint uses the standard request logs and metrics. Pages are watched by the web-vitals budget in CI. |
| VII. Simplicity & smallest viable change | Mostly existing tools: Tailwind tokens, Radix, CSS and React's own `<ViewTransition>`. Five small runtime dependencies and one dev dependency are justified in Complexity Tracking. No new backend service, no schema change. |

**Result**: PASS. The new dependencies and the sample-data API are recorded in Complexity Tracking.

**Re-check after Phase 1**: PASS.
- The data model adds no tables; the design guide entities are code and documentation.
- The contract adds two read-only routes with the 001 error shape.
- The screen inventory has a layout pattern for every screen.

## Project Structure

### Documentation (this feature)

```text
specs/012-responsive-redesign/
├── spec.md
├── plan.md              # this file
├── research.md          # Phase 0 (R1–R13)
├── data-model.md        # Phase 1: design guide entities, status map, screen inventory, overview figures
├── quickstart.md        # Phase 1: how to see and verify the redesign
├── contracts/
│   ├── overview-api.openapi.yaml   # GET /overview, GET /overview/first-steps
│   └── design-guide.md             # tokens, breakpoints, components, motion and imagery rules
├── checklists/
│   └── requirements.md
└── tasks.md             # /sp.tasks
```

### Source Code (repository root)

```text
apps/web/
├── src/app/
│   ├── globals.css                    # Lagoon & Ink tokens, breakpoints, fluid type, motion and view-transition CSS, reduced motion
│   ├── fonts/                         # Inter and Plus Jakarta Sans variable woff2 + OFL licence (next/font/local)
│   ├── layout.tsx                     # fonts, MotionProvider, metadata
│   ├── page.tsx                       # removed: / is now the dashboard home
│   ├── not-found.tsx, error.tsx       # designed error pages
│   ├── (auth)/login, invite           # new sign-in look with illustration
│   ├── (dashboard)/layout.tsx         # AppShell: grouped side menu / icon rail / drawer, top bar, command palette
│   ├── (dashboard)/page.tsx           # NEW overview home page (US5) + first-steps guide (US4)
│   ├── (dashboard)/settings/design/   # NEW design guide screen (admins)
│   └── (dashboard)/**/page.tsx        # all 78 routes restyled and made responsive (US1, US2)
├── src/components/
│   ├── ui/                            # restyled: button, card, badge, input, select, native-select, tabs, table, dialog, sheet, dropdown, toaster, form, label
│   │   └── + tooltip, popover, skeleton, empty-state, page-header, data-table, stat-card, sticky-actions, panes, status-badge, command, chart (lazy)
│   ├── shell/                         # app-shell, side-nav, nav-groups, top-bar, mobile-drawer
│   ├── motion/                        # motion-provider, page-transition, reveal, stagger, count-up
│   ├── illustrations/                 # original SVG components (empty states, errors, sign-in, moments)
│   ├── brand/                         # logo mark
│   ├── overview/                      # home cards, charts, first-steps
│   └── mobile/                        # 011 phone screens restyled (US6)
├── src/lib/design/                    # status map, breakpoints, nav groups, motion presets
├── e2e/screens.spec.ts                # NEW screen check (all routes × 11 widths, touch, axe, reduced motion, screenshots)
├── e2e/home-us5.spec.ts               # NEW home page per role
└── playwright.config.ts               # + `screens` project depending on chromium and phone

apps/api/src/modules/overview/         # NEW read-only: overview.service.ts, first-steps.service.ts, overview.controller.ts, overview.module.ts
packages/shared/src/overview.ts        # OverviewResponse, FirstSteps, ranges
apps/api/src/modules/link-pages        # (existing 005 link page helper restyled: page() in link-redirect.service.ts)
tools/demo-api/                        # NEW typed sample-data API for local previews and the web-vitals check
tools/perf/web-bundle-budget.ts        # NEW first-load JS budget per route vs baseline
tools/perf/web-vitals.ts               # NEW LCP/CLS/INP on the production build with the demo API
```

**Structure Decision**: The existing web application layout is kept. The work is in `apps/web`,
with one read-only API module and its shared types, two perf tools and a sample-data API for
previews.

## Delivery strategy

The redesign touches every screen, so it is delivered in batches. Each batch is pushed once and
fixed from CI.

1. **Foundation (blocks everything):**
   - tokens, fonts, breakpoints, motion provider, status map;
   - the app shell and navigation;
   - the restyled base components and the new layout primitives;
   - the `screens` check, written first and failing.
2. **US1 + US2 by area.** Each area batch restyles its screens and makes them responsive together,
   since both touch the same files. The area becomes green in the `screens` check before the next
   one starts. The order follows how much the office uses each area:
   1. live chat;
   2. campaigns and templates;
   3. contacts;
   4. automation (flows, drips, automations, keywords);
   5. AI;
   6. ads;
   7. commerce;
   8. integrations, numbers and settings;
   9. reports and remaining screens.
3. **US3 motion and US4 imagery and empty states**, across all screens.
4. **US5:** the overview API and the home page.
5. **US6:** the phone app and the public pages.
6. **Polish:**
   - the design guide screen;
   - the perf budgets;
   - docs;
   - the release checklist, with the product owner's review of the screenshots.

## Complexity Tracking

| Addition | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| `motion` 14 (with `LazyMotion` and `m`: about 5 KB, plus about 15 KB of features loaded once) | Staggered entrances, reveal-on-scroll, count-up and presence animations with one reduced-motion switch (FR-018, FR-020) | Plain CSS cannot animate elements leaving the page or run scroll reveal without per-screen observers; our own helpers would repeat a tested library. Page changes use React's built-in `<ViewTransition>`, not this library. |
| `recharts` 3 (loaded only on the home page) | Responsive, accessible trend charts with tooltips (FR-028) | Hand-made SVG charts would need our own scales, axes, tooltips and resizing. Lazy loading keeps other pages' budgets unchanged. |
| `@radix-ui/react-tooltip`, `@radix-ui/react-popover` | Full values of truncated text, icon-rail labels and compact filters (FR-003, FR-009), accessible by keyboard and touch | Native `title` attributes do not work on touch or with screen readers reliably. |
| `cmdk` | The command palette that reaches any screen in two key presses (FR-003, US2 "polished navigation") | A custom combobox would repeat keyboard handling and filtering; cmdk is small and headless. |
| `@axe-core/playwright` (dev) | Automated WCAG checks on every route (SC-003) | Manual audits of 90+ screens would not repeat on every change. |
| `tools/demo-api` (sample-data API, dev and CI only) | Web-vitals checks on the production build without a database (SC-005, FR-034), and UI previews on low-memory PCs | Running Postgres, Redis and MinIO for a perf check makes CI slower; the team's 4 GB PC cannot run them at all. The demo data is typed with the web's own types, so it cannot drift silently. |
