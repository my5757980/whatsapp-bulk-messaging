# Tasks: Premium Look and Feel ("Relay")

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [DESIGN.md](../../DESIGN.md)
**Tests**: test-first (constitution V). A task is marked [X] only after CI confirms it.
`[P]` = can run in parallel (different files).

## Phase 1: Setup

- [X] T001 Record the design system in DESIGN.md (palette with roles, type scale, radius and depth,
  motion, imagery, voice, anti-patterns) and link it from README "Design and responsiveness".
- [X] T002 [P] Add `gsap` 3.15.1 (exact pin) to apps/web; remove the unused `motion` dependency.
- [X] T003 [P] Copy the Latin variable WOFF2 files and OFL licences of Atkinson Hyperlegible Next, Atkinson
  Hyperlegible Mono and Bricolage Grotesque into `app/fonts/`; remove Inter and Plus Jakarta Sans.
- [X] T004 [P] Add the generated art (`src/assets/art/signin-conversation.webp`, `campaign-sent.webp`) and
  their provenance in DESIGN.md.

## Phase 2: Foundation (blocks every story)

- [X] T005 Test: update `tests/design-contrast.test.ts` with the Relay pairs (marigold, read blue, mist) —
  fails until the tokens exist.
- [X] T006 Tokens: new values and tokens in `globals.css` (palette, `--font-*`, radius scale, depth,
  motion durations and easings, Radix layer open/close keyframes, dark menu scrollbar).
- [X] T007 Fonts in `app/layout.tsx` (`--font-body`, `--font-display`, `--font-mono`; mono not preloaded).
- [X] T008 Test: `tests/gsap-loader.test.ts` — the loader animates nothing under reduced motion, cleans up
  on unmount and leaves the final state when GSAP fails to load.
- [X] T009 `lib/motion/gsap.ts`: lazy `loadGsap()` and `useGsapMoment(scope, build)`.

## Phase 3: User Story 1 — a design language of our own (P1)

- [X] T010 [P] [US1] Button: sizes, press depth, busy state (`aria-busy` + spinner), icon-only size.
- [X] T011 [P] [US1] Input, NativeSelect, Select, textarea: 40 px fields, inset hairline, focus ring, invalid state.
- [X] T012 [P] [US1] Badge and StatusBadge: dot + label, softer fills, no all caps.
- [X] T013 [P] [US1] Card, PageHeader, SubNav and Tabs (sliding marker), Table and DataTable (tabular
  numbers, sentence-case headers, row hover).
- [X] T014 [P] [US1] Dialog, Sheet, DropdownMenu, Popover, Tooltip, Toaster: open and close animations, depth.
- [X] T015 [P] [US1] Skeleton and EmptyState: mist surfaces, illustration palette.

## Phase 4: User Story 2 — a calm, clear frame (P1)

- [X] T016 [US2] Test (e2e): account menu holds Two-factor, Alerts and Sign out; update specs that used the
  loose links (`inbox-us7-alerts`, `security-us6-2fa`, desktop sign-out).
- [X] T017 [US2] `components/shell/account-menu.tsx`; TopBar uses it (search, assistant, bell, account).
- [X] T018 [US2] SideNav: sentence-case group names, active marker, compact rhythm, dark scrollbar.
- [X] T019 [US2] MobileDrawer and the phone tab bar in the new language.

## Phase 5: User Story 3 — a home page with a pulse (P1)

- [X] T020 [US3] Test (unit): `journeyStages()` shares and labels; ledger entries per role.
- [X] T021 [US3] Test (e2e): `home-us5` — band numbers equal the overview, ledger links by label, two
  columns at 390 px, page height at 390 px.
- [X] T022 [US3] `components/overview/journey-band.tsx` with the GSAP drawing sequence.
- [X] T023 [US3] `components/overview/ledger.tsx` replacing OverviewCards; "needs you" list.
- [X] T024 [US3] Home page composition, home skeleton to match, first steps restyled.

## Phase 6: User Story 4 — imagery and moments (P2)

- [X] T025 [US4] Sign-in layout with the art (next/image, blur placeholder, sizes), GSAP entrance.
- [X] T026 [US4] KeyMoment "campaign is on its way" with the art and a short flight.
- [X] T027 [P] [US4] Restyle the SVG illustrations to the Relay palette.

## Phase 7: User Story 5 — motion with a purpose (P2)

- [X] T028 [US5] Live chat list: FLIP reorder when a chat moves to the top (GSAP Flip).
- [X] T029 [US5] motion-us3: keep reduced-motion, page-change and CLS checks green; add the home band.

## Phase 8: User Story 6 — lists, forms and detail pages (P2)

- [X] T030 [US6] Live chat: bubbles with tails and ticks, composer tools grouped, profile section labels.
- [ ] T031 [P] [US6] Campaigns, contacts, templates lists and detail headers.
- [ ] T032 [P] [US6] Forms: campaign wizard, template editor, settings pages.
- [X] T033 [P] [US6] Remove all-caps section labels app-wide (profile pane, reports, settings).

## Phase 9: Polish and verification

- [X] T034 Render key screens at 390, 768, 1440 and 1920 px, critique, fix (DESIGN.md "QA notes").
- [X] T035 CI: build-test, e2e (screens strict), web-perf within budget.
- [X] T036 Release checklist `checklists/release.md`.
