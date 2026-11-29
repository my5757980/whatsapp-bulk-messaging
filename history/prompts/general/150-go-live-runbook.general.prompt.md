---
id: 150
title: Go-Live Runbook
stage: general
date: 2026-11-30
surface: agent
model: claude-opus-5-5
feature: none
branch: go-live-runbook
user: Muhammad Yaseen
command: none
labels: ["go-live", "runbook", "meta", "business-verification", "deployment"]
links:
  spec: null
  ticket: null
  adr: null
  pr: null
files:
 - docs/go-live.md
 - README.md
tests:
 - none (documentation); env names, commands and page names checked against .env.example, the api Dockerfile, the config schema and the dashboard's settings menu
---

## Prompt

(Asked whether to start the step-by-step go-live guide now that every feature is built, the user chose "Haan, shuru karo (Recommended)".)

## Response snapshot

- Wrote `docs/go-live.md` and linked it from the README. It works through the steps in order, with
  owners and checkboxes:
  - **A, start first:** the business portfolio, an https website, business verification, the
    number, the server and domain names.
  - **B, Meta app and account:** the app, the number with the display name and PIN, the system user
    token, the payment method, messaging limits, App Review.
  - **C, server:** the services, images, production `.env`, the first start with the first admin
    and 2FA, monitoring, backups.
  - **D, connect WhatsApp:** webhooks, the connection wizard, the rate card, templates, first real
    messages.
  - **E, optional parts:** AI agent, links and drips, stores, ads, payments and catalog, the website
    button, the phone app.
  - **F, final checks.**
- Checked Meta's process against its pages on 2026-11-30:
  - business verification starts in Security Center (full control needed); details are matched
    first, documents only when needed;
  - tokens come from a system user with three permissions and two assets;
  - limits are per portfolio (250 → 2,000 through verification or volume);
  - pricing is per message since July 2025, with service messages beyond the free tier charged from
    1 October 2026;
  - webhooks are set in WhatsApp → Configuration.
  - App Review for a company using only its own account is not settled by those pages; the
    runbook says so.
- Checked commands against the repository. The first admin and the 2FA reset run in the migrate
  image (`npm run db:seed`, `npm run auth:reset-2fa`). The example's `META_GRAPH_BASE_URL` must be
  removed in production.

## Outcome

- ✅ Impact: one ordered runbook for go-live, and the guide starts at step A.
- 🧪 Tests: none (documentation).
- 📁 Files: docs/go-live.md, README.md.
- 🔁 Next prompts: walk the user through A1–A3 (portfolio, website, business verification), then the
  number and the server.
- 🧠 Reflection: Meta's developer pages leave out the verification documents; the Business Help
  Center articles fill that gap.

## Evaluation notes (flywheel)

- Failure modes observed: the first draft said to leave `META_GRAPH_BASE_URL` unset; `.env.example`
  sets it to the local double, so the runbook now says to remove it.
- Graders run and results (PASS/FAIL): none.
- Prompt variant (if applicable): none.
- Next experiment (smallest change to try): none.
