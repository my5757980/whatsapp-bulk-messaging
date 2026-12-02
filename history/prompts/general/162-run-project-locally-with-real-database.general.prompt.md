---
id: 162
title: Run Project Locally With Real Database
stage: general
date: 2026-11-30
surface: agent
model: claude-opus-5-5
feature: none
branch: main
user: Muhammad Yaseen
command: none
labels: ["local-run", "docker", "postgres", "mock-meta", "manual-check"]
links:
  spec: null
  ticket: null
  adr: null
  pr: null
files:
 - none in the repo (launcher script and sample data script in the session scratchpad)
tests:
 - local: API /api/health answers, login 200 for the new admin, mock number connected (201), templates synced, three inbound chats created
---

## Prompt

nahiii to ab phlayyy tum  mujayyyy project  real database kayy sath open kar kayy do browser mayyy may sab ab check karuuu

## Response snapshot

- The Meta business portfolio is not made yet, so the user wants to check the whole app first.
- Built `@wbm/shared` and the API once (no `next build`), started Docker Desktop and only this
  project's Postgres (5434), Redis (6380) and MinIO (9000) containers, and applied migrations with
  `prisma migrate deploy` (no reset; the existing data stays: about 110,000 contacts, 5 campaigns,
  5 numbers).
- Dropped the Docker VM's file cache to free memory (free memory rose from about 390 to 830 MB).
- Started the API, the worker, mock Meta and the website (`next dev`) in one minimized window that
  stops everything when closed.
- The old test admin's password was unknown, so a new admin `owner@company.test` was seeded; a mock
  number "Office" was connected, its templates synced, and three sample customer chats sent.
- Opened http://localhost:3000/login in the default browser. First visits compile each page (about a
  minute on this PC); later visits are fast.

## Outcome

- ✅ Impact: the platform runs locally on a real Postgres database for the user's own checks.
- 🧪 Tests: health, login, number connection, template sync and inbound chats checked by hand.
- 📁 Files: none in the repo.
- 🔁 Next prompts: the user's findings from the manual check.
- 🧠 Reflection: on a 4 GB PC the Docker VM's cache is the easiest memory to win back.

## Evaluation notes (flywheel)

- Failure modes observed: the seeded test admin's password had changed; a new admin was added instead
  of changing the old one.
- Graders run and results (PASS/FAIL): manual checks PASS.
- Prompt variant (if applicable): none.
- Next experiment (smallest change to try): pre-compile the main pages if the first visits feel too slow.
