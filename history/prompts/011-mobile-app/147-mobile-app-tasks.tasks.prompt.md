---
id: 147
title: Mobile App Tasks
stage: tasks
date: 2026-11-29
surface: agent
model: claude-opus-5-5
feature: 011-mobile-app
branch: 011-mobile-app
user: Muhammad Yaseen
command: /sp.tasks
labels: ["tasks", "mobile", "pwa", "service-worker", "push", "offline", "vcard"]
links:
  spec: specs/011-mobile-app/spec.md
  ticket: null
  adr: null
  pr: null
files:
 - specs/011-mobile-app/tasks.md
 - specs/011-mobile-app/research.md
 - specs/011-mobile-app/data-model.md
 - specs/011-mobile-app/plan.md
 - specs/011-mobile-app/contracts/service-worker.md
 - specs/011-mobile-app/contracts/app-api.openapi.yaml
tests:
 - none (task generation); the format check passed (66 tasks, sequential IDs, story labels only in story phases); the OpenAPI file parses with js-yaml
---

## Prompt

011-mobile-app

(The user answered "haaa" to generating the tasks, and said "continue" twice while they were being written.)

## Response snapshot

- tasks.md has 66 tasks:

  | Phase | Tasks |
  |---|---|
  | Setup | 4 |
  | Foundational | 12 |
  | US1 | 7 |
  | US2 | 5 |
  | US3 | 7 |
  | US4 | 7 |
  | US5 | 5 |
  | US6 | 6 |
  | US7 | 7 |
  | Polish | 6 |

- Tests come first in every story:
  - unit tests in shared, api and web
  - integration tests with the fake push sender
  - contract cases in a new app.contract-spec.ts
  - Playwright specs in a new Chromium `phone` project, with the installed app, the iPhone and the
    Contact Picker emulated
- Delivery is in batches: US1–US3 (the MVP), then US4–US6, then US7 with Polish. Tasks are marked
  only after CI confirms them.
- Checking the code changed the design documents in three places:
  - **Updates:** the worker is built with the release version inside (`apps/web/sw/sw.js` →
    `public/sw.js`), so even an old cached page picks up updates. The shell is served from the cache
    first (SC-002) and updates are applied at safe moments (FR-005). Development mode uses the
    network first.
  - **Never sent twice:** live chat sends carry a `clientId`, stored as `chat_messages.client_id`
    (unique per chat), so a retry after a dropped connection is not sent again (FR-019, SC-006).
  - **Import preview:** the phone import has a `dryRun` that returns each number's result before
    importing (US7 scenario 3). An expired session keeps drafts; sign-out deletes the phone data.
- Smaller fixes:
  - the summary module is named `mobile`
  - the service worker contract's click rule no longer depends on the display mode, which a worker
    cannot see
  - a YAML description with a comma is now quoted

## Outcome

- ✅ Impact: 011 is ready for /sp.implement.
- 🧪 Tests: none run (tasks stage).
- 📁 Files: tasks.md, plus fixes to research, data model, plan and both contracts.
- 🔁 Next prompts: /sp.implement for 011 (the MVP batch first).
- 🧠 Reflection: reading the 002 send path showed there was no idempotency, and reading the update
  path showed that registering with a version in the URL would never update a cached shell. Both
  were found by checking the code before writing the tasks.

## Evaluation notes (flywheel)

- Failure modes observed: the plan's first service worker update design would have left cached
  shells on the old version; it was fixed before implementation.
- Graders run and results (PASS/FAIL): task format check PASS; OpenAPI parse PASS.
- Prompt variant (if applicable): none.
- Next experiment (smallest change to try): none.
