# Implementation Plan: Installable Mobile App for the Team

**Branch**: `011-mobile-app` | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/011-mobile-app/spec.md`

## Summary

Make the platform an installable app for Android and iPhone home screens, with phone-sized screens
for the work members do on the go:
- **Install and sign in:** a web app manifest, icons, install help, the same accounts and 2FA.
- **Live chat on phones:** chats, the composer, saved replies, templates, media, notes, take over,
  resolve and transfer.
- **Alerts:** the 002 browser alerts on phones (iPhone from the home screen), with alert kinds and
  hidden message text.
- **Fast start and offline:** the shell opens from the phone; the last loaded chats can be read
  offline; drafts are kept.
- **Quick views:** campaigns, drips, ads and AI agents, with pause and resume.
- **Broadcast from a template**, and **contacts** with call, chat and phone contact import.

**Technical approach** (see research.md):
- **Installing:** `app/manifest.ts` (Next.js 16) named by the existing `APP_NAME`, icons drawn with
  `next/og`, `appleWebApp` metadata, an *Install app* button from `beforeinstallprompt`, and iPhone
  steps (R1).
- **Phone shell:** one new client route `/m/[[...screen]]` with bottom tabs, switching screens with
  the History API so no network is needed; it reuses the existing hooks, API client and live chat
  parts, restyled; the desktop pages do not change (R2).
- **Service worker:** the 002 worker, built with the release version inside, extended with versioned
  caches for the shell and static files, the shell served from the cache first, never caching API
  answers, quiet updates and the alert payload's target path (R3).
- **Offline data:** the TanStack Query cache for allowlisted queries, persisted per member to
  IndexedDB with `@tanstack/react-query-persist-client` and our own small persister; drafts in the
  same database; everything deleted on sign-out; live chat sends carry a client id, so a retry after a
  dropped connection never sends twice (R4).
- **Alerts:** six alert kinds with per-member switches and *hide message text* on
  `notification_preferences`; `push_devices` learns whether it is the app or a browser and the
  platform; iPhone alerts only from the installed app after a tap (R5).
- **Phone contacts:** the Contact Picker API where it exists (Chrome on Android), otherwise a vCard
  file parsed in the browser; only names and numbers reach a new import route, which records consent
  only when the member confirms it (R6).
- **Broadcast:** the 001 campaign routes behind a phone wizard for the common cases;
  `started_in_app` labels the campaign (R7).
- **Quick views:** one summary route built from the existing report queries (R8).

## Technical Context

**Language/Version**: TypeScript 6.0 (strict) on Node.js 26 LTS, the same as 001–010

**Primary Dependencies**:
- **Existing:**
  - Next.js 16.4 (App Router, `app/manifest.ts`, `next/og` `ImageResponse`), React 19.3,
    TanStack Query 5.107, Tailwind CSS 4
  - NestJS 12.5, Prisma 7.10, BullMQ 6.7, zod 4, `web-push` (002), libphonenumber-js
  - from earlier features:
    - 001: campaigns, estimate and launch, templates, contacts and the phone check, roles, audit
    - 002: live chat screens and routes, the event stream, `sw.js`, push devices, preferences and
      the notify processor, presence
    - 004, 005, 007: AI agents, drips and ads with their result queries and pause routes
    - 009: template kinds and their limits
    - 010: segments, global attributes, lead source kinds, 2FA
- **New dependency:** `@tanstack/react-query-persist-client` (official, the same 5.x major as
  `@tanstack/react-query`), for offline reading (Complexity Tracking).

**Storage**:
- **Changed tables:**
  - `push_devices`: `kind`, `platform`
  - `notification_preferences`: six alert kind switches and `hide_message_text`
  - `chat_messages`: `client_id` (unique per chat)
  - `campaigns`: `started_in_app`
- **New enum:** `PushDeviceKind`. **New audit action:** `contacts.phone_imported`.
- **One migration:** `20261219000000_mobile_app`.
- **On the phone:** IndexedDB `wbm-app-<userId>` (allowlisted query cache, drafts) and Cache Storage
  for the shell and static files (never API answers).

**Testing**:
- Vitest:
  - unit: vCard parser, alert decisions, cache allowlist, install helpers
  - integration: Postgres and Redis with the fake push sender (002)
  - contract: OpenAPI responses
- Playwright e2e in Chromium with phone emulation (Pixel-sized viewport): manifest and service
  worker, offline shell, chats at 360 pixels, alerts settings, quick views, broadcast, contacts.
- Integration, contract and e2e run in CI (no Docker on the development machine). iPhone install and
  alerts are checked by hand (release checklist).

**Target Platform**:
- Server: the company's own Linux server (api, worker, web, Postgres, Redis, MinIO), as for 001–010.
- Phones: current Chrome on Android, and Safari on iOS/iPadOS 16.4+ (alerts need the home screen).

**Project Type**: Web application in the existing monorepo (apps/api, apps/web, packages/shared,
tools/mock-meta); the app is the web app installed, not a separate project.

**Performance Goals**:
- SC-002: the shell and the last loaded chat list within 2 seconds of tapping the icon, on 3G speed
  or offline
- SC-003: 95% of alerts on the phone within 10 seconds of the event
- SC-006: the screen current again within 5 seconds of the connection returning
- SC-008: 200 picked phone contacts imported in under 30 seconds

**Constraints**:
- No separate backend: every route lives in the existing api; the phone uses the same session
  cookie, CSRF header, roles and 2FA.
- Data on a phone is per member and deleted on sign-out; the service worker never caches API
  answers.
- iPhone alerts need the installed app (Apple rule); the Contact Picker exists only on Android Chrome
  (R5, R6).
- Phones are masked by role everywhere, including alerts; *Call* only for roles that see full
  numbers.
- No sending while offline, and never a duplicate send after reconnecting.

**Scale/Scope**:
- Up to 30 team members, each with up to 5 alert devices; 20 numbers; 500,000 contacts.
- 7 stories, 32 requirements; 1 new client route with about 15 screens, 2 new api routes, 4 changed
  tables.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | How this plan complies |
|---|---|
| I. Official WhatsApp Cloud API & policy | No new sending path: replies, templates and broadcasts go through the existing 001/002 routes, so the 24-hour window, approved templates, opt-in for marketing, opt-out and the kill switch all apply. Imported phone contacts are opted in only when the member confirms consent, which is recorded (R6). |
| II. Original product, no copying | Screens, icon and wording are our own; the feature list comes from the public inventory. |
| III. Security & privacy by default | Same authentication, roles, CSRF and 2FA. Phone data per member, deleted on sign-out; no API answers in service worker caches. Alerts carry no full numbers for masked roles and never codes. Phone import sends only picked names and numbers and audits counts only (R4, R5, R6, R9). |
| IV. Reliable bulk messaging | The phone broadcast uses the 001 campaign engine (queue, rate limits, retries, pause). No offline queue, and live chat sends carry a client id, so nothing is sent late or twice (R4, R7). |
| V. Test-first | Every story starts with failing unit, integration, contract and e2e tests; push is faked; iPhone checks are listed for real devices (R10). |
| VI. Observability | Push alert results by kind, device counts by kind and phone imports, with a push failure alert (R11). |
| VII. Simplicity & smallest viable change | The web app becomes installable; no new backend, no store apps, no service worker library. One small official dependency, justified below. Desktop pages are untouched. |

**Result**: PASS. The new dependency is recorded in Complexity Tracking.

**Re-check after Phase 1**: PASS.
- The data model adds columns to four existing tables and no new tables.
- The contracts add two routes with the 001 error shape and extend two earlier schemas.
- The service worker contract keeps API answers out of shared caches.

## Project Structure

### Documentation (this feature)

```text
specs/011-mobile-app/
├── spec.md
├── plan.md              # this file
├── research.md          # Phase 0 (R1–R11)
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   ├── app-api.openapi.yaml   # /app/summary, /contacts/phone-import; changes to the 001 and 002 contracts
│   └── service-worker.md      # caches, updates, the alert payload and clicks
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/sp.tasks)
```

### Source Code (repository root)

```text
packages/shared/src/mobile/
├── vcard.ts                      # parseVCards: 2.1 quoted-printable, 3.0, 4.0 (R6)
├── alerts.ts                     # alert kinds, defaults, wantsAlert() (R5)
└── app.ts                        # persist allowlist, cache and import limits (R4, R6)

apps/api/
├── prisma/schema.prisma + migrations/20261219000000_mobile_app/
└── src/modules/
    ├── inbox/notifications/      # notify processor: alert kinds, preferences, device target paths (R5)
    ├── inbox/notifications/notification-prefs.controller.ts   # alert switches, hide text
    ├── inbox/notifications/push-devices.controller.ts         # kind, platform
    ├── inbox/messages/           # clientId on live chat sends (R4)
    ├── mobile/app-summary.service.ts + controller + mobile.module.ts   # GET /app/summary (R8)
    ├── contacts/phone-import.service.ts + controller          # POST /contacts/phone-import (R6)
    ├── campaigns/                # startedInApp on create (R7)
    └── (touched) metrics, alerts, audit actions

apps/web/
├── sw/sw.js + scripts/build-sw.mjs   # the worker source, and the step that writes public/sw.js (R3)
├── src/app/manifest.ts           # web app manifest (R1)
├── src/app/app-icon/[size]/route.tsx   # icons drawn with next/og (R1)
├── src/app/layout.tsx            # appleWebApp metadata, apple-touch-icon, service worker registration
├── src/app/(mobile)/m/[[...screen]]/page.tsx + layout.tsx   # the phone shell (R2)
├── src/components/mobile/        # tabs, offline banner, install help, chats, chat, composer sheet,
│                                 #   alerts settings, results, broadcast wizard, contacts, phone import
├── src/lib/app/                  # IndexedDB persister, drafts, online state, display mode, service worker client
└── e2e/app-us*.spec.ts           # phone emulation specs

tools/mock-meta/                  # no change (the app uses the existing mock routes)
```

**Structure Decision**: the existing monorepo layout. The phone shell is one new route group in the
web app; the api gains a small `mobile` module and the phone import in `contacts`, and extends the
002 notification and send code. Shared parsing and alert rules live in `@wbm/shared`.

## Delivery order

- **Setup and foundation:**
  - the migration and enum
  - the shared modules (vCard parser, alert kinds, app limits)
  - the manifest, icons and the service worker skeleton with versioned caches
  - the phone shell route with tabs, the online state and the IndexedDB persister
  - the changed 001/002 contracts, the new audit action and metrics
- **Batch 1, the MVP (P1):**
  - **US1:** install, install help, sign-in landing on `/m`, quiet updates
  - **US2:** live chat on phones
  - **US3:** alert kinds, preferences, device kinds and target paths, iPhone handling
- **Batch 2 (P2):**
  - **US4:** offline reading, drafts, refresh on reconnect, clearing on sign-out
  - **US5:** quick views with pause and resume
  - **US6:** the phone broadcast
- **Batch 3 (P3) and Polish:**
  - **US7:** contacts, call and chat, phone contact import
  - Polish: metrics and alert, RBAC with the new contract, docs, the release checklist with the
    real-phone checks
- **Dependencies:**
  - US2 and US3 need the shell.
  - US4 needs the persister (foundation) and US2's screens.
  - US5, US6 and US7 are independent of one another.

## Complexity Tracking

| Addition | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| New dependency `@tanstack/react-query-persist-client` | Reading the last loaded chats offline and opening the shell with data within 2 seconds (FR-017, FR-018, SC-002) | Writing our own dehydrate/hydrate would repeat TanStack's rules for stale, failed and in-flight queries and risk showing one member's data to another; `localStorage` is too small and blocks the page. |
