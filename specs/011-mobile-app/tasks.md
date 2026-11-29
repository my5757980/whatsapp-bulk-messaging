---
description: "Task list for the installable mobile app (feature 011)"
---

# Tasks: Installable Mobile App for the Team

**Input**: Design documents from `/specs/011-mobile-app/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/app-api.openapi.yaml,
contracts/service-worker.md, quickstart.md

**Tests**: REQUIRED (constitution Principle V). Each story's tests come first and must fail before
its implementation.
- **No real push services or phones in tests.** Integration tests use the fake push sender of
  apps/api/test/integration/inbox-notifications.int-spec.ts. E2e registers alert devices through the
  API, as feature 002 does, because headless browsers have no push service. Customer messages come
  from the mock inbound CLI (`npm run mock:inbound`).
- **Phones in e2e.** A Playwright `phone` project (Chromium, Pixel 7) runs `app-us*.spec.ts`. Init
  scripts emulate the installed app (display mode) and the iPhone (user agent); a fake stands in for
  the Contact Picker (T004). Real iPhone and Android checks go in the release checklist (T066).

**Organization**: by user story (spec.md US1–US7) after Setup and Foundational, in the plan's
delivery order. Pushes are batched: US1–US3 (the MVP), US4–US6, then US7 with Polish.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an unfinished task)
- **[Story]**: the user story (US1–US7); Setup, Foundational and Polish tasks have none
- Paths are relative to the repository root (npm workspaces: `apps/api`, `apps/web`,
  `packages/shared`, `tools/mock-meta`)

---

## Phase 1: Setup (shared infrastructure)

**Purpose**: contract lint, the new dependency, the phone e2e project and its helpers.

- [ ] T001 [P] Register the 011 contract:
  - add specs/011-mobile-app/contracts/app-api.openapi.yaml to the `lint:contracts` script in package.json
  - add `'app-api.openapi.yaml'` (feature folder `011-mobile-app`) to `ContractFile` and `FEATURE_OF` in apps/api/test/contract/openapi-validator.ts
- [ ] T002 [P] Add `@tanstack/react-query-persist-client` to apps/web/package.json, at the same version as the installed `@tanstack/react-query` (5.107.x), with `npm install -w @wbm/web` updating package-lock.json (the plan's one new dependency)
- [ ] T003 [P] Add a `phone` project to apps/web/playwright.config.ts: Chromium with `devices['Pixel 7']`, `testMatch: /app-us.*\.spec\.ts/` and service workers allowed. The existing `chromium` project ignores the same files.
- [ ] T004 [P] Write apps/web/e2e/app-helpers.ts and the contact card fixtures:
  - `signInOnPhone(page, email, password, totpSecret?)`
  - `asInstalledApp(page)`: an init script that makes `matchMedia('(display-mode: standalone)')` match
  - `IPHONE_UA` and `asIphone(page)`
  - `fakeContactPicker(page, people)`: an init script that defines `navigator.contacts.select`
  - `expectNoSideScroll(page)` (`scrollWidth <= clientWidth`) and `expectTapTarget(locator)` (at least 44×44)
  - apps/web/e2e/fixtures/phone-contacts-21.vcf (vCard 2.1, quoted-printable, a non-Latin name, a mobile and a landline) and phone-contacts-30.vcf (vCard 3.0, two people)

---

## Phase 2: Foundational (blocking prerequisites)

**Purpose**: the schema, shared rules, earlier contracts, the worker's build and caches, the app's
helpers and the phone shell.

**⚠️ CRITICAL**: no user story work can begin until this phase is complete.

- [ ] T005 Write the migration apps/api/prisma/migrations/20261219000000_mobile_app/migration.sql per data-model.md §6, then update apps/api/prisma/schema.prisma and run `prisma generate`:
  - the enum `PushDeviceKind` (`BROWSER`, `APP`)
  - `push_devices.kind` (default `BROWSER`) and `platform` (varchar 12)
  - `notification_preferences`: `alert_new_chat`, `alert_my_chat_message`, `alert_other_chat_message`, `alert_waiting`, `alert_assigned` and `alert_mention` (default true), and `hide_message_text` (default false)
  - `chat_messages.client_id` (uuid), with a partial unique index on `(conversation_id, client_id)` where it is not null
  - `campaigns.started_in_app` (default false)
- [ ] T006 [P] Write packages/shared/src/mobile/alerts.ts and alerts.test.ts (research R5):
  - `ALERT_KINDS` in the order `new_chat`, `my_chat_message`, `other_chat_message`, `waiting`, `assigned`, `mention`, with labels in our own words
  - `AlertPreferences`, `DEFAULT_ALERT_PREFERENCES` (every kind on, text shown) and `wantsAlert(prefs, kind)`
  - `messageAlertKind({ newChat, ownerId, memberId })`: `new_chat`, else `my_chat_message` for the owner, else `other_chat_message`
  - tests: the defaults, each switch, the order of the message kinds
- [ ] T007 [P] Write packages/shared/src/mobile/vcard.ts and vcard.test.ts (research R6). `parseVCards(text)` returns `Array<{ name: string | null; phones: Array<{ value: string; types: string[] }> }>`; the tests cover:
  - versions 2.1, 3.0 and 4.0 (`TEL;VALUE=uri:tel:…`), CRLF and LF endings, and a byte order mark
  - folded lines, and 2.1 quoted-printable soft line breaks
  - `CHARSET` with quoted-printable (UTF-8 and Windows-1252), decoded with `TextDecoder`
  - `FN`, with `N` as a fallback; escaped `\,` and `\;`
  - every `TEL` with its types (`TYPE=CELL`, `TYPE=cell,voice` and the bare 2.1 `CELL`)
  - other properties and broken cards skipped; at most 1,000 cards and 10 numbers each; names cut to 120 characters
- [ ] T008 Write packages/shared/src/mobile/app.ts, and export the three mobile modules from packages/shared/src/index.ts:
  - the limits: 1,000 people per import, 10 numbers each, names of 120 and numbers of 30 characters; 20 cached chats with their last 50 items; 24 hours for the phone cache
  - `PhoneImportRequestSchema` (zod) per contracts/app-api.openapi.yaml, shared by the web app and the api
- [ ] T009 [P] Update the earlier contracts:
  - specs/002-team-inbox/contracts/inbox-api.openapi.yaml:
    - the six alert switches and `hideMessageText` on `GET` and `PUT /me/notification-preferences`; `PUT` takes any subset, with at least one field
    - `kind` and `platform` on `POST /me/push-devices` and `PushDevice`
    - an optional `clientId` (uuid) on `POST /inbox/conversations/{id}/messages` and `/template`
  - specs/001-whatsapp-bulk-messaging/contracts/dashboard-api.openapi.yaml: an optional `startedInApp` on `CampaignInput`, and a required `startedInApp` on `Campaign`
- [ ] T010 [P] Add `contacts.phone_imported` to apps/api/src/modules/audit/audit-actions.ts and to `PENDING` in apps/api/test/unit/audit-coverage.spec.ts
- [ ] T011 [P] Set up the worker's build and headers (research R3, contracts/service-worker.md §1):
  - move apps/web/public/sw.js to apps/web/sw/sw.js (`git mv`), with `const VERSION = '__WBM_VERSION__'` and `const DEV = __WBM_DEV__`
  - write apps/web/scripts/build-sw.mjs. It writes apps/web/public/sw.js with:
    - the version: `APP_VERSION`, else the first 12 characters of `GITHUB_SHA`, else the build time
    - `DEV`, set by `--dev`
  - run the script from `predev` (with `--dev`) and `prebuild` in apps/web/package.json, and add apps/web/public/sw.js to .gitignore
  - next.config.ts:
    - `NEXT_PUBLIC_BUILD_VERSION`, with the same rule as the worker's version
    - for `/sw.js`, the headers `Cache-Control: no-cache, no-store, must-revalidate` and `Content-Security-Policy: default-src 'self'; script-src 'self'`
    - cases in apps/web/tests/security-headers.test.ts
- [ ] T012 Write the worker's caches and updates in apps/web/sw/sw.js (contracts/service-worker.md §2 and §5). Write the tests first in apps/web/tests/sw.test.ts; they run the worker source against fake `self`, `caches`, `clients` and `fetch`.
  - **install:**
    - `/m` and `/m/offline` go into `wbm-shell-<v>`
    - the `/_next/static/*` files that the `/m` page references go into `wbm-static-<v>`
    - no `skipWaiting`, except on `SKIP_WAITING`
  - **fetch** (same-origin `GET` only):
    - navigations under `/m` get the cached page for that URL, else the cached `/m`, else the network
    - `/_next/static/*`, `/app-icon/*` and fonts are cache first
    - with `DEV`, both go to the network first and use the cache only offline
    - everything else is left alone
  - **activate:** delete the caches of other versions, then `clients.claim()`
  - **messages:** `VERSION?` → `VERSION`; `SKIP_WAITING`; `UPDATED` sent to windows after activation
  - **tests:** each routing case, `/api/*` never touched, the cache names, old caches deleted, the messages
  - The 002 `push` and `notificationclick` handlers stay unchanged here; US3 changes them.
- [ ] T013 [P] Write the app helpers in apps/web/src/lib/app/, tests first in apps/web/tests/app-lib.test.ts:
  - **display.ts:**
    - `isStandalone()`: display mode standalone, or `navigator.standalone`
    - `phonePlatform()`: `android`, `ios` (including iPads that report a desktop agent), `desktop` or `other`
    - `deviceKind()`: `APP` when standalone
  - **online.ts:** `useOnline()`, from `navigator.onLine`, the `online` and `offline` events, and failed requests
  - **sw-client.ts:** `useServiceWorker()`:
    - registers `/sw.js` with `updateViaCache: 'none'`
    - calls `update()` when the app opens and each time it is shown again
    - applies a waiting version as research R3 says: at start; when the app is hidden; or within 10 seconds of opening if no draft has been typed
    - reloads on `controllerchange`
    - exposes `updatedTo` for the "Updated" notice (the last seen version is kept in `localStorage`, inside try/catch)
  - **navigate.ts:** `useAppNavigate()` (`window.history.pushState` within `/m`) and `useScreen()` (`usePathname()` → `{ tab, id }`)
- [ ] T014 [P] Write the phone storage in apps/web/src/lib/app/persist.ts and drafts.ts (research R4, data-model.md §4). Write the tests for the pure parts first, in apps/web/tests/app-persist.test.ts.
  - `createIdbPersister(userId)` for `@tanstack/react-query-persist-client`: database `wbm-app-<userId>`, store `query-cache`, key `client`
  - `shouldPersistQuery(query)` keeps only successful queries of these kinds:
    - inbox lists
    - the items of the last 20 opened chats, trimmed to their last 50 items
    - saved replies and approved templates
    - opened contacts and the app summary
  - `rememberMember(userId)` and `lastMember()` (`wbm-app-user` in `localStorage`, inside try/catch), and `deleteMemberData(userId)`
  - drafts.ts: `useDraft(conversationId)` loads the draft, saves it after a short pause and offers `clear()`, in the store `drafts`
- [ ] T015 [P] Add the 011 web types and keys:
  - `makeQueryClient()` (with the existing defaults) and `queryKeys.appSummary(range)` in apps/web/src/lib/query.tsx
  - apps/web/src/lib/app/api.ts: typed calls and types for `/app/summary`, `/contacts/phone-import`, and the extended preferences and devices
- [ ] T016 Write the phone shell (research R2):
  - apps/web/src/app/(mobile)/layout.tsx and apps/web/src/app/(mobile)/m/[[...screen]]/page.tsx: client-only, with no personal data in the server HTML. The layout gives the shell its own `QueryClientProvider` with `makeQueryClient()`.
  - apps/web/src/app/(mobile)/m/offline/page.tsx: a static "You're offline" page
  - apps/web/src/components/mobile/shell.tsx:
    - a top bar, a slot for the offline banner, and bottom tabs by permission: *Chats* (`inbox.view`), *Contacts* (`contacts.view`), *Results* (`campaigns.view`) and *More*
    - the screen comes from `useScreen()` after mount, with a skeleton before
    - `useInboxEvents` for members with `inbox.view`, the 010 two-factor reminder, and `useServiceWorker()`
  - placeholder screens, which the stories fill

**Checkpoint**: the foundation builds; the shared and web unit tests pass; story work can start.

---

## Phase 3: User Story 1 - Install the app and sign in (Priority: P1) 🎯 MVP

**Goal**: members install the platform on Android and iPhone home screens, sign in with the same
account and two-factor sign-in, land on live chat, and get new versions without reinstalling.

**Independent Test**: install on an Android phone and an iPhone, sign in with and without two-factor
sign-in, then close the app and reopen it from the home screen (quickstart US1).

### Tests for User Story 1 ⚠️ (write first, must fail)

- [ ] T017 [P] [US1] Write the unit tests apps/web/tests/app-install.test.ts:
  - `installState()`: hidden when standalone; the *Install app* button when a `beforeinstallprompt` event was captured; the iPhone steps in Safari on iOS; hidden elsewhere
  - `landingPath(permissions, { standalone, width })`: `/m` for the installed app and phone-sized screens, `/campaigns` otherwise
  - `firstScreen(permissions)`: chats, else results, else contacts, else more
- [ ] T018 [P] [US1] Write the Playwright e2e apps/web/e2e/app-us1-install.spec.ts:
  - `/manifest.webmanifest` has:
    - the name from `APP_NAME` (default "WhatsApp Platform")
    - `id` and `start_url` `/m`, `scope` `/` and `display` `standalone`
    - the colours, and the 192, 512 and maskable icons, served as PNGs of those sizes
  - `/sw.js` answers with `no-cache` and the strict CSP; on `/m` the worker controls the page after a reload
  - Android: a dispatched `beforeinstallprompt` shows *Install app* on `/login` and in the shell, and tapping it calls `prompt()`
  - iPhone: the install help shows the Share → *Add to Home Screen* steps; in the installed app it is hidden
  - signing in:
    - signing in as the installed app lands on *Chats*
    - a 2FA member needs the code (e2e/totp.ts); the password alone never opens the app
    - reopening `/m` keeps the session; after signing out, `/m` goes to `/login`

### Implementation for User Story 1

- [ ] T019 [P] [US1] Write apps/web/src/app/manifest.ts and apps/web/src/app/app-icon/[size]/route.tsx (research R1):
  - the manifest:
    - read at request time (`dynamic = 'force-dynamic'`)
    - `name` and `short_name` from `APP_NAME` (default "WhatsApp Platform"; the short name cut to 12 characters)
    - `id`, `start_url`, `scope`, `display`, and the colours from the design tokens
  - the icons:
    - drawn with `ImageResponse` from `next/og`: our own chat-bubble glyph
    - sizes 180, 192, 512 and `maskable-512` (drawn inside the safe zone)
    - long cache headers, and 404 for other sizes
- [ ] T020 [P] [US1] Extend the root metadata in apps/web/src/app/layout.tsx: `appleWebApp` (capable, status bar style), `icons.apple` (`/app-icon/180`), and a `viewport` export with `themeColor` and `viewportFit: 'cover'`
- [ ] T021 [US1] Write the install help:
  - apps/web/src/lib/app/install.ts: captures `beforeinstallprompt` early (it is imported by the root layout), with `installState()`, `landingPath()` and `firstScreen()`
  - apps/web/src/components/mobile/install-help.tsx: the *Install app* button, the iPhone steps with our own simple drawings, and a dismissal remembered in `localStorage`
  - where it shows:
    - on phone-sized screens of apps/web/src/app/(auth)/login/page.tsx, which also registers the worker there (`useServiceWorker()`)
    - in the shell: a dismissible banner in the browser, and on *More*
- [ ] T022 [US1] Wire the landing:
  - the login page's `signedIn()` goes to `landingPath()`
  - the shell opens on `firstScreen()`
  - apps/web/src/app/(dashboard)/layout.tsx shows *Open the phone view* (`/m`) on screens under 768 pixels
- [ ] T023 [US1] Write apps/web/src/components/mobile/updated-notice.tsx: "Updated" shown once in the shell, from `useServiceWorker().updatedTo`

**Checkpoint**: the app installs, signs in and updates (quickstart US1).

---

## Phase 4: User Story 2 - Live chat on the phone (Priority: P1) 🎯 MVP

**Goal**: agents answer customers from a 360-pixel phone screen with every daily live chat action.

**Independent Test**: on a 360-pixel screen, reply with text, a saved reply, a camera photo, and a
template after the window closes; add a note; take over, transfer and resolve; check the chat on a
computer (quickstart US2).

### Tests for User Story 2 ⚠️

- [ ] T024 [P] [US2] Write the Playwright e2e apps/web/e2e/app-us2-live-chat.spec.ts, at a 360×780 viewport:
  - **the list:** a customer message from the mock inbound CLI appears in *Chats* with the masked phone for an agent, the last message, time, unread count and state; the tabs and filters match the web
  - **sending:** text; a saved reply, with "/" and with the button; a photo through the file chooser (an image from e2e/images.ts; the camera input has `capture`); a media library file
  - **the window:** after a message sent with `--at -25h` (as apps/web/e2e/inbox-us2-window-history.spec.ts does), only the template step is offered
  - **actions:** a note; take over; transfer to a colleague in a sheet; resolve. Each change shows on the web inbox in a second page.
  - **profile and history:** the profile opens in a sheet; older messages load when scrolling up
  - **layout:** no sideways scroll on the list, chat, composer and profile; the main buttons are at least 44×44; the composer stays above the keyboard (a smaller `visualViewport`)
  - **visibility:** an agent with visibility rules sees only their chats; a link to another chat shows "This chat is not available"

### Implementation for User Story 2

- [ ] T025 [US2] Write the phone chat list apps/web/src/components/mobile/chats/chats-screen.tsx:
  - move the conversation list query out of apps/web/src/components/inbox/conversation-list.tsx into `useConversations(filters)` in apps/web/src/lib/inbox-queries.ts; the desktop list keeps working as before
  - the 002 tabs, counts and filters
  - rows with the contact (masked by role), preview, time, unread count and state
  - pull to refresh; a row opens `/m/chats/{id}` with `useAppNavigate()`
- [ ] T026 [US2] Write the phone chat apps/web/src/components/mobile/chats/chat-screen.tsx:
  - move the chat and items queries out of apps/web/src/components/inbox/chat-view.tsx into apps/web/src/lib/inbox-queries.ts
  - a header with back, the contact (masked by role), the reply window countdown, and a menu: take over, transfer, resolve, profile
  - the timeline with apps/web/src/components/inbox/chat-item-view.tsx, older pages when scrolling up, and live updates from the event stream
  - "This chat is not available" for 403 and 404
- [ ] T027 [US2] Write the phone composer apps/web/src/components/mobile/chats/composer-bar.tsx:
  - text with "/" for saved replies
  - an attach sheet: the camera (`accept="image/*" capture="environment"`), the gallery, and the media library through apps/web/src/components/inbox/media-picker.tsx
  - the template step when the window is closed (apps/web/src/components/inbox/template-sender.tsx), and a note mode (note-composer.tsx)
  - the 002 parts get a `variant="phone"` only where their layout needs it; desktop behaviour stays the same
  - it stays above the keyboard through `visualViewport` (a `--keyboard-inset` CSS variable)
  - files over the 002 limits are refused before upload, with the limit in the message
- [ ] T028 [US2] Write apps/web/src/components/ui/sheet.tsx and the chat actions:
  - a bottom sheet on the existing dialog, with safe-area padding
  - used for transfer (the transfer-dialog.tsx content), the profile (profile-panel.tsx with `variant="sheet"`), and the attach and template steps
  - take over and resolve through the 002 routes, with the same confirmations

**Checkpoint**: live chat works on a phone (quickstart US2).

---

## Phase 5: User Story 3 - Alerts on the phone (Priority: P1) 🎯 MVP

**Goal**: alerts arrive even with the app closed: new chats, messages in the member's chats, chats
waiting for an agent, and chats assigned to them. Tapping an alert opens the chat. Members choose
the kinds they get and can hide message text.

**Independent Test**: with the app closed, trigger each kind, tap the alert and land in the chat;
turn one kind off and check it stops (quickstart US3).

### Tests for User Story 3 ⚠️

- [ ] T029 [P] [US3] Write the unit tests apps/api/test/unit/inbox/alert-payload.spec.ts for `alertPayload()`:
  - each kind's title and body: the contact's name, the masked phone for agents, the event titles
  - hidden text ("New message"); the body cut to 80 characters; never a full phone for masked roles
  - `url` by device kind (`/m/chats/{id}` for `APP`, `/inbox?c={id}` for `BROWSER`), `tag` and `kind`
- [ ] T030 [P] [US3] Write the integration test apps/api/test/integration/app-alerts.int-spec.ts, with the fake push sender of inbox-notifications.int-spec.ts:
  - **message kinds:**
    - the first message of a new chat, or of a new opening of a chat, gives `new_chat` to everyone who may see it
    - a later message gives `my_chat_message` to the member who took over and `other_chat_message` to the others
  - **event kinds:** waiting → `waiting`; a transfer → `assigned`; a mention → `mention`
  - **switches:**
    - each switch off stops that kind on all the member's devices, while the other kinds still arrive
    - members without a preferences row get every kind
  - **payloads:** hidden text; masked titles for agents; `APP` and `BROWSER` devices get their own `url`; payloads carry `kind`
  - **devices:**
    - devices register with `kind` and `platform`, and the same endpoint registered again from the app becomes `APP`
    - the 5-device limit, pause and the 404/410 removal are unchanged
    - members with an open event stream still get no push
  - **preferences:** `GET` and `PUT /me/notification-preferences` with any subset; 422 for unknown fields
- [ ] T031 [P] [US3] Write the contract cases in apps/api/test/contract/app.contract-spec.ts (a new file): the changed 002 `/me/notification-preferences` and `/me/push-devices` responses
- [ ] T032 [P] [US3] Write the Playwright e2e apps/web/e2e/app-us3-alerts.spec.ts:
  - *More → Alerts* in the installed app: the switches and *Hide message text* stay after a reload, and the desktop alerts page shows the same values
  - a device registered through the API with `kind: APP` and `platform: android` shows as "App · Android", and can be paused and removed
  - an iPhone in the browser: the screen explains the home-screen step and offers no *Turn on alerts*; in the installed iPhone app, *Turn on alerts* comes after the explanation
  - a sixth device gets the 002 limit message

### Implementation for User Story 3

- [ ] T033 [US3] Add the alert kinds to the api (research R5). Files are in apps/api/src/modules/inbox/notifications/ unless named otherwise.
  - **notification-prefs.controller.ts:** `GET` answers every field with its default; `PUT` takes any subset (strict, at least one field) and upserts the row
  - **push-devices.controller.ts and its service:**
    - `kind` (default `BROWSER`) and `platform` on register
    - registering a known endpoint again updates its kind, platform and label
    - both fields in `PushDeviceDto`
  - **the message job:** it gains `newChat` in apps/api/src/modules/inbox/inbox-queue.ts, set in apps/api/src/modules/inbox/inbound/inbound-chat.handler.ts from `outcome.created || outcome.newOpening`
  - **alert-payload.ts:** the pure `alertPayload()`
  - **inbox-notify.processor.ts:**
    - each member's kind comes from `messageAlertKind`, with `intervened_by_id` as the owner
    - `requesting` maps to `waiting` and `transferred` to `assigned`
    - recipients are filtered by `wantsAlert` with their preferences, read in one query
    - payloads come from `alertPayload()`
  - **push.service.ts:** `payloadFor(recipient, device)`, so the `url` follows the device kind
- [ ] T034 [P] [US3] Update the worker's alerts in apps/web/sw/sw.js (contracts/service-worker.md §3–§4), tests first in apps/web/tests/sw.test.ts:
  - the notification shows `title`, `body` and `tag`, and keeps `url` and `kind`
  - a click focuses an open window of the platform (preferring one under `/m` for app targets and under `/inbox` for browser targets) and moves it to `url`; otherwise it opens a window
  - only same-origin paths starting with `/` are followed; other values fall back to `/m` or `/inbox`
- [ ] T035 [P] [US3] Write the alert settings in the web app:
  - apps/web/src/components/alerts/alert-preferences.tsx: the six switches in our own words and *Hide message text*, each saved at once (optimistic, back on error)
  - apps/web/src/lib/app/push.ts:
    - `turnOnAlerts()`: an explanation first; the permission only after a tap; on iPhone only in the installed app; when the permission was denied, how to allow it in the phone's settings
    - it subscribes and registers the device with `deviceKind()` and `phonePlatform()`
    - `turnOffAlertsHere()`, used at sign-out
  - apps/web/src/components/mobile/more/alerts-screen.tsx: this phone's state, the switches, and the devices with their kind and platform
  - apps/web/src/app/(dashboard)/account/notifications/page.tsx: the switches and device labels, using push.ts instead of its own subscribe code

**Checkpoint**: US1–US3 work on their own. Push the MVP batch and fix CI.

---

## Phase 6: User Story 4 - Fast start and a clear offline state (Priority: P2)

**Goal**: the app opens at once with the last loaded chats and stays readable offline, with drafts
kept. It refreshes by itself when the connection returns, never sends a message twice, and leaves
nothing behind after sign-out.

**Independent Test**: load chats, go offline, browse, type a draft, come back online and send it
(quickstart US4).

### Tests for User Story 4 ⚠️

- [ ] T036 [P] [US4] Write the integration test apps/api/test/integration/send-client-id.int-spec.ts:
  - a text send and a template send, each repeated with the same `clientId`, answer the same item and queue one send each
  - two chats may use the same `clientId`; sends without one behave as before; a non-UUID gets 422
- [ ] T037 [P] [US4] Add the contract cases for the 002 send routes with `clientId` to apps/api/test/contract/app.contract-spec.ts
- [ ] T038 [P] [US4] Write the Playwright e2e apps/web/e2e/app-us4-offline.spec.ts:
  - **offline:** load *Chats*, open two chats, then call `context.setOffline(true)`. The banner shows; send, take over and resolve are disabled with a reason; the open chat stays readable.
  - **reload offline:** type a draft and reload while offline. The shell, the list and both chats come from the phone within 2 seconds, and the draft is still there (SC-002).
  - **back online:**
    - a customer message is sent from the mock inbound CLI while the phone is offline
    - when the connection returns, the banner goes, and the list and chat show the message within 5 seconds without a reload
    - the draft is sent once (SC-006)
  - **cut-off send:** a send cut off by going offline shows *Not sent* and *Retry*, and the retry gives one message
  - **another member:** after signing out and signing in as another member, none of the first member's chats show, and no `wbm-app-<firstId>` database remains

### Implementation for User Story 4

- [ ] T039 [US4] Accept `clientId` in apps/api/src/modules/inbox/messages/session-send.service.ts and template-send.service.ts:
  - an optional uuid, stored on the chat item
  - a repeat within the same chat answers the existing item without sending, also when two repeats race (the unique index decides)
- [ ] T040 [US4] Turn on offline reading in apps/web/src/app/(mobile)/layout.tsx:
  - `PersistQueryClientProvider` with `shouldPersistQuery`, `buster` = `NEXT_PUBLIC_BUILD_VERSION` and `maxAge` of 24 hours
  - the last member's database opens first; when `/auth/me` names another member, the app switches to theirs and deletes the previous member's database
  - when the connection returns: refetch what is on screen, and reopen the event stream (apps/web/src/lib/inbox-events.ts)
  - apps/web/src/components/mobile/offline-banner.tsx
- [ ] T041 [US4] Add drafts and safe sends to apps/web/src/components/mobile/chats/composer-bar.tsx:
  - drafts come from drafts.ts. They stay offline, after an expired session and across updates, and are cleared after a confirmed send.
  - each message gets one `clientId`
  - offline, sending and the other actions (take over, resolve, transfer, attach) are disabled with a reason
  - a failed send shows *Not sent* with *Retry*, and the retry uses the same `clientId`
- [ ] T042 [US4] Write apps/web/src/lib/app/sign-out.ts, used by the shell's *More* screen and by apps/web/src/app/(dashboard)/layout.tsx:
  - it removes this phone's alert device (`DELETE /me/push-devices/{id}`), unsubscribes, calls `deleteMemberData()` and `POST /auth/logout`, and clears the query client
  - a 401 keeps the phone data; the api client's redirect to `/login` is unchanged

**Checkpoint**: offline reading, drafts and sign-out work (quickstart US4).

---

## Phase 7: User Story 5 - Quick views of campaigns, drips, ads and AI agents (Priority: P2)

**Goal**: compact quick views of campaigns, drips, ads and AI agents, with their key results for
today and the last 7 days, and pause or resume where the role allows.

**Independent Test**: compare each quick view with its web page; pause and resume from the phone;
check what an agent sees (quickstart US5).

### Tests for User Story 5 ⚠️

- [ ] T043 [P] [US5] Write the integration test apps/api/test/integration/app-summary.int-spec.ts:
  - **sections by permission:** an agent gets campaigns, drips and ads with no `canPause`, and no `aiAgents`; an admin gets all four with `canPause`
  - **the numbers equal the web routes at the same moment (SC-009):**
    - campaign counts and `GET /campaigns/{id}`
    - drip counts and `GET /drips/{id}/results`
    - ad results and `GET /ads/campaigns/{id}/results`, for the same range
    - agent counts and the `GET /ai-agents` stats
  - **ranges and limits:** `today` and `7d` in the company time zone; at most 10 items per section; 422 for another range
- [ ] T044 [P] [US5] Add the contract cases for `GET /app/summary` (an admin and an agent) to apps/api/test/contract/app.contract-spec.ts
- [ ] T045 [P] [US5] Write the Playwright e2e apps/web/e2e/app-us5-results.spec.ts:
  - as an admin, *Results* shows the four sections with the numbers of their web pages for today and 7 days, each linking to its page
  - pause and resume an active drip from its card, with the web's confirmation; the audit log shows both
  - as an agent: no pause or resume, and no AI agents section

### Implementation for User Story 5

- [ ] T046 [US5] Write apps/api/src/modules/mobile/app-summary.service.ts, app-summary.controller.ts (`GET /app/summary`, `campaigns.view`) and mobile.module.ts, registered in apps/api/src/app.module.ts (research R8). They use the services the web pages use:
  - **campaigns:** running and scheduled counts, totals, and up to 10 campaigns launched or active in the range, with the counts their page shows (the 001 totals and the 009 replied count)
  - **drips:** in it now, finished and left, from drip-results.service.ts
  - **ads:** the month's spend and cap, chats and leads, from ad-results.service.ts for the range
  - **AI agents** (only with `ai.manage`): conversations, answered and handed over, from the agents.service.ts stats for the range
  - **`canPause`:** from the permission each pause route requires (`campaigns.launch`; `ai.manage` for agents)
- [ ] T047 [P] [US5] Write the phone results screen apps/web/src/components/mobile/results/results-screen.tsx:
  - a today / 7 days switch, and the four sections as compact cards that link to the web pages
  - pause and resume only with `canPause`, through the existing routes and the web's confirmations:
    - campaigns: `pause` and `resume`
    - drips: `pause` and `activate`
    - ads: `pause` and `resume`
    - AI agents: `unpublish` and `publish`
  - disabled offline

**Checkpoint**: quick views work (quickstart US5).

---

## Phase 8: User Story 6 - Start a broadcast from a template (Priority: P2)

**Goal**: managers create and send a broadcast from an approved template on the phone, with the
web's checks.

**Independent Test**: from the phone, send a campaign to a segment, with one variable from the
contact name and one fixed; check it on the web (quickstart US6).

### Tests for User Story 6 ⚠️

- [ ] T048 [P] [US6] Write the integration test apps/api/test/integration/campaign-started-in-app.int-spec.ts: `startedInApp: true` is stored and returned by create, get and list; the default is false; it changes no launch rule
- [ ] T049 [P] [US6] Add the contract cases for `POST /campaigns` and `GET /campaigns/{id}` with `startedInApp` to apps/api/test/contract/app.contract-spec.ts
- [ ] T050 [P] [US6] Write the Playwright e2e apps/web/e2e/app-us6-broadcast.spec.ts, at 360 pixels:
  - the number, an approved template, a saved segment, one variable from the contact name with a fallback, and one fixed text
  - the estimate with exclusions and cost; send now
  - the campaign shows "Started in the app" on the web list, with its results
  - a carousel template saves a draft with *Finish on a computer*

### Implementation for User Story 6

- [ ] T051 [US6] Add `startedInApp` to `CampaignInputSchema` in apps/api/src/modules/campaigns/campaigns.service.ts: stored on create only, and returned by the campaign views
- [ ] T052 [US6] Write the phone wizard apps/web/src/components/mobile/broadcast/broadcast-wizard.tsx. It is the screen `/m/broadcast`, opened from *Results → New broadcast*, and needs `campaigns.manage` and `campaigns.launch`.
  - **steps:**
    1. number
    2. approved template
    3. audience: a saved segment (`SEGMENT`), one tag (`FILTER`) or all opted-in contacts (`ALL_OPTED_IN`)
    4. variables: contact field, attribute, global attribute or fixed text, with fallbacks
    5. estimate
    6. send now or schedule
  - it calls the 001 campaign routes with `startedInApp: true`, reusing the variable mapping parts of apps/web/src/components/campaigns/wizard/mapping-step.tsx where they fit
  - templates with media headers, carousel cards or offers, and an *Other audience* choice, save a draft that says *Finish on a computer*
  - disabled offline
- [ ] T053 [P] [US6] Show "Started in the app" on apps/web/src/app/(dashboard)/campaigns/page.tsx and apps/web/src/app/(dashboard)/campaigns/[id]/page.tsx

**Checkpoint**: US4–US6 work on their own. Push the second batch and fix CI.

---

## Phase 9: User Story 7 - Contacts on the go, and importing phone contacts (Priority: P3)

**Goal**: find contacts, call and chat with them, and import people from the phone's address book or
a contact card file, with consent.

**Independent Test**: search, call and chat; import three picked people with and without consent;
import a contact card file (quickstart US7).

### Tests for User Story 7 ⚠️

- [ ] T054 [P] [US7] Write the unit tests apps/api/test/unit/contacts/phone-import.spec.ts for `checkImportPhone(raw, defaultCountry)`, which uses `libphonenumber-js/max`:
  - E.164 for mobiles; `FIXED_LINE_OR_MOBILE` and unknown types accepted
  - `invalid`; `not_mobile` for landlines, toll-free and premium numbers
  - duplicates within one import
- [ ] T055 [P] [US7] Write the integration test apps/api/test/integration/phone-import.int-spec.ts:
  - **consent:** picker and vCard imports, with and without `consentConfirmed`:
    - new contacts become `OPTED_IN` with source `IMPORT`, the note and a consent event, or stay `UNKNOWN`
    - existing `UNKNOWN` contacts are opted in only with the confirmation
    - `OPTED_OUT` contacts never change
  - **contact details:** names fill only empty names; new contacts get the lead source `IMPORT` "Phone contacts", and existing ones keep theirs
  - **checks:** skipped numbers come with their reasons; a dry run gives the same answer and writes nothing
  - **limits and access:** agents (no `contacts.manage`) get 403; 1,001 people get 422; 200 people in one request finish within 30 seconds (SC-008)
  - **audit:** the entry has the counts and `consentConfirmed`, never names or numbers; dry runs are not audited
- [ ] T056 [P] [US7] Add the contract cases for `POST /contacts/phone-import` (a dry run and an import) to apps/api/test/contract/app.contract-spec.ts
- [ ] T057 [P] [US7] Write the Playwright e2e apps/web/e2e/app-us7-contacts.spec.ts:
  - search by name and by phone (masked for an agent); the profile shows tags, attributes, consent, lead source and recent chats
  - *Call* is a `tel:` link for an admin and absent for an agent; *Chat* opens the chat, or the template step when the window is closed
  - with `fakeContactPicker`: pick three people, see each number checked, and import without consent (consent stays unknown)
  - without a picker: choose the two fixtures, confirm consent, and see the imported, matched and skipped counts with reasons

### Implementation for User Story 7

- [ ] T058 [US7] Write apps/api/src/modules/contacts/phone-import.service.ts and phone-import.controller.ts in the contacts module (`POST /contacts/phone-import`, `contacts.manage`, `PhoneImportRequestSchema`; research R6, data-model.md §3):
  - numbers are checked with the company's default country (`checkImportPhone`) and matched by E.164
  - **one transaction:**
    - new contacts get `leadSourceFor('IMPORT', 'Phone contacts')`
    - only when consent is confirmed, they are created `OPTED_IN` with source `IMPORT` (as the 001 import processor does), and `ConsentService.recordImportOptIns` records it with the note "Phone contacts import, confirmed by <member>"
    - names fill empty names
  - `dryRun` checks and matches without writing; skipped numbers are masked for roles without `phones.full`
  - the audit entry `contacts.phone_imported` holds the counts only
- [ ] T059 [P] [US7] Write the phone contacts screens apps/web/src/components/mobile/contacts/contacts-screen.tsx and contact-screen.tsx:
  - search through the 001 contacts route, after a short pause in typing
  - the profile, with tags, attributes, consent, lead source and recent chats
  - *Call* (`tel:`) only with `phones.full`
  - *Chat* opens `/m/chats/{id}`, or starts a chat with a template (as message-on-whatsapp.tsx does) when there is none or the window is closed
- [ ] T060 [US7] Write the phone import apps/web/src/components/mobile/contacts/phone-import.tsx:
  - *Import from phone* uses the Contact Picker where `navigator.contacts.select` exists (`['name', 'tel']`, several people, after a tap)
  - otherwise, *Import a contact card file* (`.vcf`, parsed with `parseVCards`)
  - a preview from a dry run lists each name and number with its result, then the consent confirmation
  - the result shows the imported, matched and skipped counts, with reasons
  - disabled offline

**Checkpoint**: contacts and phone imports work (quickstart US7).

---

## Phase 10: Polish & Cross-Cutting Concerns

- [ ] T061 [P] Add the observability of research R11:
  - **metrics** in apps/api/src/common/metrics/metrics.service.ts, with their instrumentation points:
    - `wbm_push_alerts_total{kind,result}` (`sent`, `failed`, `gone`), in push.service.ts
    - the `wbm_push_devices{kind}` gauge, collected on scrape
    - `wbm_phone_imports_total{result}` (imported, matched and skipped numbers), in phone-import.service.ts
  - **alert** `WbmPushFailing` (over 20% failed in 15 minutes, with at least 20 sent) in ops/alerts.yml, with cases in apps/api/test/unit/alerts.spec.ts
- [ ] T062 [P] Empty the 011 `PENDING` list in apps/api/test/unit/audit-coverage.spec.ts
- [ ] T063 [P] Add contracts/app-api.openapi.yaml to apps/api/test/integration/rbac.int-spec.ts
- [ ] T064 [P] Configure the app name for the web service:
  - document `APP_NAME` for the web container in README.md, next to `API_INTERNAL_URL`
  - add it, with its default, to .env.example
  - check that apps/web/Dockerfile keeps the generated public/sw.js
- [ ] T065 [P] Update the docs:
  - README.md: a Mobile app section (installing on Android and iPhone, alerts, offline use, phone contacts)
  - specs/011-mobile-app/quickstart.md, if steps changed
  - docs/research/aisensy/feature-inventory-2026-11-19.md: mark item 12.4, and update the roadmap
- [ ] T066 Run every quickstart row end to end (in CI where the machine's memory does not allow it). Record the results in specs/011-mobile-app/checklists/release.md, with these real-phone items:
  - **Android (Chrome):** install, sign in with 2FA, each alert kind with the app closed, opening from an alert, offline reading, and SC-002 on a slow connection with the production build
  - **iPhone (iOS 16.4+):** add to the home screen, turn on alerts in the installed app, receive and open an alert
  - **Name and icon** on both home screens; **HTTPS** for the production address
  - **Phone contacts:** imports from an Android address book and from an iCloud `.vcf` export, with non-Latin names

---

## Dependencies & Execution Order

- **Setup (T001–T004)** → **Foundational (T005–T016)** → stories.
- **The MVP batch:**
  - **US1** needs the foundation: the worker (T011–T012), the helpers (T013) and the shell (T016).
  - **US2** needs the shell (T016).
  - **US3** needs the migration (T005), the alert rules (T006) and the helpers (T013). Its worker
    task T034 follows T012.
- **Batch 2:**
  - **US4** needs the phone storage (T014) and US2's composer (T027).
  - **US5** and **US6** need only the foundation.
- **Batch 3:** **US7** needs the vCard parser and limits (T007, T008); Polish comes last.

### Within each story

Tests first → api services and controllers → wiring into earlier modules → web screens.

## Parallel Opportunities

- **Setup:** T001–T004 run in parallel.
- **Foundation:**
  - after T005: T006, T007, T009, T010 and T011 in parallel
  - T008 after T006 and T007; T012 after T011
  - T013, T014 and T015 in parallel; T016 last
- **US1:** T017 and T018 in parallel, then T019 and T020 in parallel; then T021 → T022 → T023.
- **US2:** T024 first; then T025 → T026 → T027 → T028 (they share the query module and the composer).
- **US3:** T029–T032 run in parallel; then T033 runs alongside T034 and T035 (different apps).
- **Batch 2:** US5 and US6 can run side by side; US4 follows US2.
- **Batch 3:** US7 runs alongside Polish tasks T061–T065.

### Parallel example: User Story 3

```text
Task: "Unit tests apps/api/test/unit/inbox/alert-payload.spec.ts" (T029)
Task: "Integration test apps/api/test/integration/app-alerts.int-spec.ts" (T030)
Task: "Contract cases apps/api/test/contract/app.contract-spec.ts" (T031)
Task: "Playwright e2e apps/web/e2e/app-us3-alerts.spec.ts" (T032)
```

## Implementation Strategy

1. **MVP:** Setup, Foundational, US1, US2 and US3, test-first. Push once and fix CI. The app then
   installs, answers chats on a phone and alerts members.
2. **Batch 2:** US4–US6 (offline use and drafts, quick views, the phone broadcast). Push and fix CI.
3. **Batch 3:** US7 and Polish. Push, fix CI, write the release checklist, then ask for the merge.
4. Tasks are marked [X] only after CI confirms them.

**Totals**: 66 tasks. Setup 4, Foundational 12, US1 7, US2 5, US3 7, US4 7, US5 5, US6 6, US7 7,
Polish 6.
