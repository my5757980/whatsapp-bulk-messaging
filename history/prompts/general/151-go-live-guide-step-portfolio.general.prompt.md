---
id: 151
title: Go-Live Guide Step Portfolio
stage: general
date: 2026-11-30
surface: agent
model: claude-opus-5-5
feature: none
branch: go-live-runbook
user: Muhammad Yaseen
command: none
labels: ["go-live", "meta", "business-portfolio", "guide"]
links:
  spec: null
  ticket: null
  adr: null
  pr: https://github.com/my5757980/whatsapp-bulk-messaging/pull/14
files:
 - docs/go-live.md
tests:
 - none (documentation)
---

## Prompt

companey  kii website to haii per mujayy ya saj nahiiiayiii wo full control wala admin access matlab kiaaaa is kaa thoraa asan lafzoo mayyy batooo gayyyy

achaaa nahiii dekhoo ya project mayy apnayyy office companeyy kayy liaa bana rahaaa hhuuuu to is liaaa un ko kuch nahii pata maloom sab kuch manayyyy kar kayy denaaa haiii full guide manayyyy karniiii haiii continue karoo

## Response snapshot

- Explained "full control" in plain words: the highest access level in the company's Meta business
  account, needed to start verification. You can check it under Settings → People.
- The user builds the platform for their office and does every step themselves. The guide starts by
  creating the company's business portfolio. The steps were checked against Meta's help page:
  - business.facebook.com → the menu under Home → Create a business portfolio;
  - the name as on the licence, then their own name and the company email, which Meta confirms.
- Runbook A1 now has these steps. It also says to give the company's owner full control and to turn
  on two-factor sign-in.
- Asked the user to collect the trade licence copy, the address and phone as on the licence, and
  the company email, then create the portfolio and reply "ho gaya".

## Outcome

- ✅ Impact: the guide's first concrete step is in the user's hands.
- 🧪 Tests: none.
- 📁 Files: docs/go-live.md (A1 and the sources).
- 🔁 Next prompts: business info and Security Center verification (A3), then the number (A4).
- 🧠 Reflection: the user is the only technical person, so each Meta term needs a one-line meaning
  and a way to check it.

## Evaluation notes (flywheel)

- Failure modes observed: an options question used Meta jargon ("full control admin access") with
  no meaning given; the user rejected it and asked what it meant.
- Graders run and results (PASS/FAIL): none.
- Prompt variant (if applicable): none.
- Next experiment (smallest change to try): explain each outside-service term inline the first time.
