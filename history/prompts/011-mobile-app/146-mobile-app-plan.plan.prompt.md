---
id: 146
title: Mobile App Plan
stage: plan
date: 2026-11-29
surface: agent
model: claude-opus-5-5
feature: 011-mobile-app
branch: 011-mobile-app
user: Muhammad Yaseen
command: /sp.plan
labels: ["plan", "mobile", "pwa", "service-worker", "push", "offline", "vcard"]
links:
  spec: specs/011-mobile-app/spec.md
  ticket: null
  adr: null
  pr: null
files:
 - specs/011-mobile-app/plan.md
 - specs/011-mobile-app/research.md
 - specs/011-mobile-app/data-model.md
 - specs/011-mobile-app/contracts/app-api.openapi.yaml
 - specs/011-mobile-app/contracts/service-worker.md
 - specs/011-mobile-app/quickstart.md
 - CLAUDE.md
tests:
 - none (planning); the new OpenAPI file parses with js-yaml; constitution gates PASS before and after design
---

## Prompt

011-mobile-app: plan the installable mobile app on the existing stack (Next.js web app made installable: web app manifest, icons, the existing sw.js extended for the app shell, offline cache and push; phone-sized layouts for live chat and the other stories; no new backend service). Research the current facts for installability on Android Chrome and iOS Safari home screen apps (manifest fields, iOS 16.4+ Web Push, display modes), the Contact Picker API support, vCard parsing, offline caching strategy with session-aware cache clearing, and alert kinds/preferences on top of the 002 push devices.

(The user answered "haaaa" to running /sp.plan, and said "continue" after the session restarted.)

## Response snapshot

- research.md R1–R11:
  - installing: `app/manifest.ts` named by `APP_NAME`, icons drawn with `next/og`, iPhone steps,
    and a real fetch handler
  - a phone shell at `/m/[[...screen]]` that reuses the existing hooks and leaves the desktop pages
    unchanged
  - the 002 `sw.js` extended with versioned shell and static caches; API answers are never cached
  - the TanStack Query cache persisted to IndexedDB per member and deleted on sign-out
  - six alert kinds that, with every switch on, send the same alerts as 002, plus hidden message text
  - the Contact Picker on Android Chrome and a browser vCard parser elsewhere, using the 001 import
    consent rule
  - the phone broadcast on the 001 campaign routes
  - one quick view summary route
  - security, testing and metrics
- data-model.md: columns on `push_devices`, `notification_preferences` and `campaigns`, one enum, one
  audit action and one migration. Data kept on the phone is described separately.
- contracts: `GET /app/summary` and `POST /contacts/phone-import`, plus the service worker contract
  (caches, updates, alert payload, clicks).
- quickstart.md: phone testing, each story, tests and the real-phone release checks.
- plan.md: the constitution check passes. The one new dependency
  (`@tanstack/react-query-persist-client`) is listed in Complexity Tracking.
- The agent context is updated. Main CI for the 010 merge is green.

## Outcome

- ✅ Impact: 011 is planned and ready for /sp.tasks.
- 🧪 Tests: none (plan stage).
- 📁 Files: plan, research, data model, two contracts, quickstart, CLAUDE.md.
- 🔁 Next prompts: /sp.tasks for 011.
- 🧠 Reflection:
  - Checking the code changed three details:
    - the 001 audience type for all opted-in contacts (`ALL_OPTED_IN`)
    - the consent rule for imports (`recordImportOptIns`, source `IMPORT`)
    - the 002 push key names
  - The 002 message alert reaches every member who may see a chat, so a third message kind was
    needed to keep today's alerts.

## Evaluation notes (flywheel)

- Failure modes observed: early drafts used setting names and an audience type that the code does
  not have; both were caught by checking the code before committing.
- Graders run and results (PASS/FAIL): constitution check PASS (twice); OpenAPI parse PASS.
- Prompt variant (if applicable): none.
- Next experiment (smallest change to try): none.
