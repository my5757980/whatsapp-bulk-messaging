---
id: 153
title: Responsive Redesign Plan
stage: plan
date: 2026-11-30
surface: agent
model: claude-opus-5-5
feature: 012-responsive-redesign
branch: 012-responsive-redesign
user: Muhammad Yaseen
command: /sp.plan
labels: ["plan", "responsive", "design-system", "motion", "view-transitions", "overview", "accessibility"]
links:
  spec: specs/012-responsive-redesign/spec.md
  ticket: null
  adr: null
  pr: null
files:
 - specs/012-responsive-redesign/plan.md
 - specs/012-responsive-redesign/research.md
 - specs/012-responsive-redesign/data-model.md
 - specs/012-responsive-redesign/contracts/overview-api.openapi.yaml
 - specs/012-responsive-redesign/contracts/design-guide.md
 - specs/012-responsive-redesign/quickstart.md
 - CLAUDE.md
 - package.json
tests:
 - none (plan); redocly lint of overview-api.openapi.yaml passes (after quoting a description with a comma)
---

## Prompt

haaaaa

(The user answered "haaaaa" to making the plan for 012; run as `/sp.plan 012-responsive-redesign`.)

## Response snapshot

- **Plan:** the Lagoon & Ink identity, built from original OKLCH tokens:
  - colors: ink chrome, lagoon actions, coral accent, iris for AI;
  - local Inter and Plus Jakarta Sans fonts (SIL OFL, no build-time network);
  - one status map;
  - `desk` and `wide` breakpoints with container queries; the composer's container fixes the live
    chat overflow at its root;
  - layout primitives: AppShell, PageHeader, DataTable (cards on phones), Panes, StickyActions,
    sheets and full-screen dialogs;
  - grouped navigation with an icon rail, a drawer and a command palette.
- **Motion:**
  - React 19.3 `<ViewTransition>` for page changes; checked in the bundled Next.js 16 guide, it
    needs no configuration;
  - `motion` 14 with LazyMotion for lists, reveals and count-up, using `MotionConfig
    reducedMotion="user"` (checked in Motion's docs);
  - CSS for hover and press.
- **Home page:** a read-only `GET /api/overview?range=today|7d|30d`, composed on the server from the
  009 reports, 002 counts, 011 summary pieces, 008 payments and 001 numbers, so totals match;
  sections are filtered by permission. Also `GET /api/overview/first-steps`, and recharts loaded
  only on the home page.
- **Proof:**
  - a Playwright `screens` project visiting every route at 11 widths, after the other projects:
    overflow, 44 px touch areas, axe and reduced motion, with screenshots as an artifact;
  - a bundle budget and web vitals on the production build, with a typed `tools/demo-api`, which
    also gives 4 GB PCs a preview.
- **New dependencies:** each version is at least two weeks old and supports React 19, checked with
  npm on 2026-11-30:
  - `motion` 14.14.0, `recharts` 3.10.1;
  - Radix `tooltip` 1.4.1 and `popover` 1.3.1, `cmdk` 1.1.1;
  - `@axe-core/playwright` 4.14.0 (dev).
- **Artifacts:** `research.md` (R1–R13); `data-model.md` (tokens, status map, the screen inventory
  of 78 routes with layout patterns, overview figures, first steps); contracts (`overview-api`,
  `design-guide`); `quickstart.md`. The constitution check passes; Complexity Tracking justifies
  the five runtime additions and the demo API.
- **Agent context:** the script wrote two cut-off lines into CLAUDE.md. They were replaced with one
  full line, and a Recent Changes entry was added. The new contract was added to `lint:contracts`.
- 📋 **ADR suggestion** (not created; needs the owner's consent): "Design system and motion stack
  for the web UI". It covers the tokens and fonts, layout primitives, `<ViewTransition>` with
  `motion`, and the screen-check strategy. Run `/sp.adr design-system-and-motion-stack`.

## Outcome

- ✅ Impact: 012 is ready for /sp.tasks.
- 🧪 Tests: none (plan); the contract lints clean.
- 📁 Files: plan, research, data model, two contracts, quickstart, CLAUDE.md, package.json.
- 🔁 Next prompts: /sp.tasks for 012 (foundation first, then area batches).
- 🧠 Reflection: reading the bundled Next.js 16 guides found `<ViewTransition>`, built into React
  19.3. It replaces a library for page transitions. Checking the existing report endpoints showed
  the 009 overview already has daily series to reuse.

## Evaluation notes (flywheel)

- Failure modes observed:
  - the agent-context script cuts off multi-line Technical Context values;
  - a YAML flow scalar with a comma broke the contract again (as in 011).
- Graders run and results (PASS/FAIL): redocly lint PASS.
- Prompt variant (if applicable): none.
- Next experiment (smallest change to try): keep Technical Context values on one line each, so the
  script copies them whole.
