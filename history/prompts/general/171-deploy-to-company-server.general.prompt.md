---
id: 171
title: Deploy To Company Server
stage: general
date: 2026-12-02
surface: agent
model: claude-opus-5-5
feature: none
branch: go-live-runbook
user: Muhammad Yaseen
command: none
labels: ["deploy", "go-live", "1panel", "docker", "dns", "security"]
links:
  spec: null
  ticket: null
  adr: null
  pr: https://github.com/my5757980/whatsapp-bulk-messaging/pull/14
files:
 - ops/deploy/compose.yml, ops/deploy/deploy.sh, ops/deploy/openresty-locations.conf (new)
 - docs/go-live.md (C0, the one-command deploy)
tests:
 - bash -n ops/deploy/deploy.sh
 - server checked through its panel: Ubuntu 22.04, 8 cores, 16 GB RAM, Docker 29.8, Compose 5.6, ports 3101 and 4101 free
---

## Prompt

nahiii likin phlayyyy deployment kartayyy haiii ok livee server par sir kayyy ok mayy tum ko sab cheezayy provide kartaa huu tum playwritee sayyy use karoo deployyy karooo with real databasee or deployy sayy phlayyy demoo data poora hataaa denaaa ok demoo dataa nahi hona chiyaa project mayyy ok

is server payy deployy karnaaa haiiii ya login password haiii with real database

[server panel address, username and password: REDACTED — secrets never go into the repository]

yahaaa sayyy ya login haiii ya domain loooo is mayyy deployy hogaaa

[cPanel address, username and password: REDACTED]

https://whatsapp-api.sbkautotrading.com/

## Response snapshot

- Demo data: production starts with an empty database and one admin; the local test data never goes to
  the server, and the demo and test tools are not part of the production images.
- The server is a 1Panel host (Ubuntu 22.04, 8 cores, 16 GB, Docker) that already runs eight other sites;
  the platform goes into its own containers on 127.0.0.1:3101 and :4101 without touching them.
- The domain's DNS is at Namecheap (cPanel): whatsapp-api.sbkautotrading.com must point to the server.
- Wrote ops/deploy (compose stack: PostgreSQL 16, Redis noeviction+AOF, MinIO, api, worker, web; a deploy
  script that writes fresh secrets on the server, builds, migrates and starts; reverse proxy rules) and
  the go-live guide's C0 step, on the go-live branch after merging main into it.
- The credentials were used only in the panels and are not written anywhere in the repository.

## Outcome

- ✅ Impact: a repeatable one-command deploy for the company's server.
- 🧪 Tests: script syntax; server inspection.
- 📁 Files: listed above.
- 🔁 Next prompts: DNS change, build and start on the server, the site and its certificate, the first admin.
- 🧠 Reflection: credentials pasted in chat must be redacted in prompt records of a public repository.

## Evaluation notes (flywheel)

- Failure modes observed: typing into the web terminal dropped characters; pasting through a clipboard
  event was reliable.
- Graders run and results (PASS/FAIL): none yet.
- Prompt variant (if applicable): none.
- Next experiment (smallest change to try): none.
