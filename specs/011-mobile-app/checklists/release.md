# Release Checklist: Installable Mobile App for the Team

**Feature**: `011-mobile-app` | **Task**: T066 | **Last run**: 2026-11-29

**Environment**:
- Windows 10, 3.9 GB RAM, Node 26 (local): lint, typecheck and unit tests. Docker was not available,
  so every check that needs Postgres, Redis or MinIO ran in CI.
- GitHub Actions ubuntu-latest (PR #13): integration, contract, e2e, Docker images, the dependency
  audit, alert rules and the secret scan.
  - Phone checks run in the Playwright `phone` project (Chromium, Pixel 7). Init scripts emulate the
    installed app and the iPhone, and a fake stands in for the Contact Picker.
  - Push goes through the fake sender of the integration tests; headless browsers have no push
    service.
  - No real phone, push service or WhatsApp account was used.

**Status**: Ready for review. All automated gates pass in CI (398714c), and every quickstart row is covered by integration or unit tests and a Playwright e2e spec.

Still open before release (section 4):
- the real-phone checks on Android (Chrome) and iPhone (iOS 16.4+)
- `APP_NAME` for the web container, and the production address on https
- phone contact imports from a real Android address book and an iCloud `.vcf` export
- the product owner's sign-off

## 1. Automated gates

| Gate | Result | Evidence |
|---|---|---|
| `npm run lint` | ✅ PASS | eslint over each changed area before every commit; CI `build-test` runs it over the whole repo |
| `npm run lint:contracts` | ✅ PASS | redocly over every contract, now with `app-api.openapi.yaml` and the changed 001 and 002 contracts |
| `npm run typecheck` | ✅ PASS | api, web (with e2e), shared (with tests) and the tools |
| `npm test` (unit) | ✅ PASS | shared 439 (new: alert kinds, the vCard parser for 2.1, 3.0 and 4.0, the import schema); web 45 (new: the service worker's caches, updates and alerts, the app helpers, the phone storage, install and landing); api (new: alert payloads, the phone number check, the WbmPushFailing rule, audit coverage) |
| `npm run test:integration` | ✅ PASS (398714c) | `app-alerts`, `send-client-id`, `app-summary`, `campaign-started-in-app`, `phone-import`, plus 011 changes in `inbox-notifications` and `rbac` |
| `npm run test:contract` | ✅ PASS (398714c) | `app.contract-spec.ts`: the 002 preferences, devices and sends with `clientId`, `GET /app/summary`, the 001 campaign with `startedInApp`, `POST /contacts/phone-import` |
| Audit coverage (T062) | ✅ PASS | `contacts.phone_imported` is recorded; the pending list is empty |
| Metrics and alerts (T061) | ✅ PASS | `wbm_push_alerts_total{kind,result}`, `wbm_push_devices{kind}`, `wbm_phone_imports_total{result}`; `WbmPushFailing` with a case in `alerts.spec.ts` |
| gitleaks (history) | ✅ PASS (398714c) | the push test keys match the existing exact-line allowlist |
| Docker images | ✅ PASS (398714c) | the web image builds `public/sw.js` in `prebuild` |
| Playwright e2e | ✅ PASS (398714c, 93 of 93) | `app-us1-install` to `app-us7-contacts` in the `phone` project, and every earlier spec |

CI per batch (all four jobs: build-test, e2e-smoke, docker-images, secret-scan):

| Batch | Commits | Result |
|---|---|---|
| Setup, foundation, US1–US3 (MVP) | 43db5f0 | typecheck: the vCard test's strict index checks; fixed in ff9a5d1 |
| Fix | ff9a5d1 | build-test, images and secret scan green; e2e 84 of 88 (helper contexts took the phone size, a tab name matched other buttons, the iPhone context had no notification permission) |
| US4–US7, polish and the e2e fixes | 99e9c00 | build-test (integration and contract included), images and secret scan green; e2e 81 of 88 (note 7) |
| Fixes | 4507ae8, 7206c68 | build-test, images and secret scan green; e2e 91 of 93 (the iPhone permission, the offline reopen) |
| Fixes | e5c10f8 | build-test, images and secret scan green; e2e 92 of 93 (the offline reopen, now with the page's state) |
| Fixes | 398714c | **all four jobs green** |

## 2. Quickstart rows (§2)

| Row | Covered by | Result |
|---|---|---|
| US1 Install and sign in | `app-install` unit, `sw` unit, `security-headers`, `app-us1-install` | ✅ |
| US2 Live chat on phones | `app-us2-live-chat` at 360 pixels | ✅ |
| US3 Alerts | `alert-payload` unit, `app-alerts`, contract, `sw` unit (clicks), `app-us3-alerts` | ✅ |
| US4 Offline | `app-persist` and `app-lib` units, `send-client-id`, contract, `app-us4-offline` | ✅ |
| US5 Quick views | `app-summary`, contract, `app-us5-results` | ✅ |
| US6 Broadcast | `campaign-started-in-app`, contract, `app-us6-broadcast` | ✅ |
| US7 Contacts and phone import | `phone-import` unit and integration, contract, `vcard` unit, `app-us7-contacts` | ✅ |

## 3. Notes on how the tasks were built

1. **Worker updates (T011–T013):** the worker's source is `apps/web/sw/sw.js`. `scripts/build-sw.mjs`
   writes `public/sw.js` with the build version before `dev` and `build`, so every release changes
   the worker's bytes, even under an old cached page.
   - In production the shell is served from the cache first.
   - In development everything goes to the network first, so nobody runs stale code.
   - A new version takes over at start, when the app goes to the background, or within 10 seconds
     of opening if nothing was typed.
2. **Safe sends (T039, T041):** live chat sends and template sends carry a `clientId`, stored as
   `chat_messages.client_id` with a unique index per chat.
   - A repeat, or two at once, answers the existing item.
   - The phone composer's sends fail at once offline (`networkMode: 'always'`), so nothing is queued
     for later.
3. **Message alerts (T033):** the 002 message alert became three kinds (`new_chat`,
   `my_chat_message`, `other_chat_message`), so members with every switch on get the same alerts as
   before.
4. **Quick views (T046)** read the services the web pages use: the campaign totals and the 009
   replied count, the drip results, the ad results for the same dates, and the AI agent page's
   definitions. They live in a small `MobileModule`.
5. **Recent chats on the phone (T059):** this needed a `contactId` filter on the 002 chat list, which
   is added to the 002 contract.
6. **Number checks (T054):** the phone import uses `libphonenumber-js/max` (the same package with its
   full metadata) to tell landlines apart. The dry run gives the preview its per-number results.
7. **Phone e2e in development (99e9c00 → 398714c):** what the full runs taught.
   - Playwright routes do not see requests from pages a service worker controls (issue 1090), so the
     phone specs answer such requests inside the page.
   - The e2e web server hides the Next.js dev tools button, which covered the composer's attach button.
   - Signing out ends with its own page load, so specs wait for /login before going there.
   - Headless Chromium contexts answer "denied" for notifications even when granted, so the iPhone
     test starts from "default", like an iPhone that was never asked.
   - In development a Next.js 16 page does not start without the dev server. So the offline test
     checks two things separately:
     - the worker's offline answer, in a second tab with the browser offline;
     - reopening from what the phone kept, with the network cut inside the page.
   - Opening a production build offline is checked on real phones (section 4).
   - Fixed in the app on the way:
     - The sign-in button waits until the page runs. Before that, a tap submitted the form natively,
       with the password in the address.
     - A signed-out member's phone database is never opened again in that page, so a late cache save
       cannot bring it back.
     - After opening offline, the app refreshes when the connection returns (FR-019). React Query
       assumes a connection at start, so it did not notice by itself.
     - Offline with nothing kept, the app says so instead of loading for ever.

## 4. Before going live

| Item | Owner | Done |
|---|---|---|
| Serve the production address on https; give the web container `APP_NAME` | Ops | ☐ |
| Android (Chrome): install, sign in with 2FA, receive each alert kind with the app closed, open a chat from an alert, read offline; check that the app opens within 2 seconds on a slow connection with the production build (SC-002) | Admin | ☐ |
| iPhone (iOS 16.4+): add to the home screen, turn on alerts in the installed app, receive and open an alert | Admin | ☐ |
| Check the app's name and icon on both home screens | Product | ☐ |
| Import phone contacts from an Android address book and from an iCloud `.vcf` export with non-Latin names | Admin | ☐ |
| Product owner's sign-off | Product | ☐ |
