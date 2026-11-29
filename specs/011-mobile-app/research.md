# Research: Installable Mobile App for the Team

**Feature**: 011-mobile-app | **Date**: 2026-11-28 | **Spec**: [spec.md](./spec.md)

Facts about browsers were checked on 2026-11-28 against the sources listed under each decision.
Where a source is old or third-party, the decision is built so that it does not depend on the
uncertain point.

## R1. Making the platform installable

- **Decision:**
  - A web app manifest from the App Router file `apps/web/src/app/manifest.ts` (Next.js 16 built-in):
    - `name` and `short_name` from the existing `APP_NAME` setting (default "WhatsApp Platform",
      the name authenticator apps already show), read at request time so one build serves any
      name; a `description`
    - `id: '/m'`, `start_url: '/m'`, `scope: '/'`, `display: 'standalone'`
    - `theme_color` and `background_color` from the design tokens
    - icons: 192×192 and 512×512 PNG, plus a 512×512 `maskable` icon
  - Icons are drawn by our own route with `next/og` `ImageResponse` (part of Next.js, no new
    dependency): a simple chat-bubble glyph of our own design, served with immutable caching.
  - iPhone: the root metadata adds an `apple-touch-icon` (180×180) and `appleWebApp` (title, status
    bar style). iOS has no install prompt event, so the app shows short steps (Share → Add to Home
    Screen) when it runs in Safari and not yet from the home screen.
  - Android/desktop Chrome: the app listens for `beforeinstallprompt` and shows an *Install app*
    button; when the event never comes, the button stays hidden.
  - The service worker of R3 has a real `fetch` handler, so the app meets Chrome's install criteria
    whether or not the prompt still needs one.
- **Facts checked:**
  - Chrome removed the fetch-handler requirement for installing from the browser menu (Chrome 108 on
    mobile, 112 on desktop); the install prompt still needed a fetch handler when that was written,
    and empty handlers do not count. ([Chrome: Revisiting installability criteria](https://developer.chrome.com/blog/update-install-criteria))
  - Next.js 16 documents `app/manifest.ts` returning `MetadataRoute.Manifest` with `name`,
    `short_name`, `start_url`, `display`, colours and 192/512 icons. ([Next.js PWA guide](https://github.com/vercel/next.js/blob/canary/docs/01-app/02-guides/progressive-web-apps.mdx))
  - From iOS/iPadOS 26, sites added to the Home Screen open as web apps by default (the add sheet's
    *Open as Web App* switch is on). ([OneSignal: Web push for iOS](https://documentation.onesignal.com/docs/web-push-for-ios))
- **Rationale:** the manifest and icons are all the platform needs to install; Next.js generates them
  from code, so the app name follows configuration.
- **Alternatives considered:** a static `manifest.json` in `public/` (cannot read the app name from
  configuration); store apps wrapping the site (out of scope by the spec).

## R2. A phone shell next to the desktop pages

- **Decision:**
  - The phone screens live in one new route, `apps/web/src/app/(mobile)/m/[[...screen]]/page.tsx`,
    a client page with its own layout: a top bar, the offline banner, and bottom tabs (*Chats*,
    *Contacts*, *Results*, *More*), shown by permission.
  - Screens change with the History API (`window.history.pushState`, supported by the App Router and
    reflected in `usePathname`/`useSearchParams`), so moving between screens never needs the network.
    Deep links keep their own paths (`/m/chats/{id}`, `/m/contacts/{id}`, `/m/broadcast`).
  - The phone screens reuse the existing data hooks, query keys, API client and the live chat parts
    that already fit (composer logic, saved reply picker, template sender, media picker, the event
    stream), restyled for 360-pixel widths; nothing in the desktop pages changes.
  - After sign-in, the installed app (display mode `standalone`) goes to `/m`; browsers keep going to
    the desktop pages, which link to `/m` on small screens.
- **Rationale:** a separate shell keeps the desktop pages stable, gives the service worker one small
  route to keep offline, and lets the phone layout be designed for one hand instead of squeezing the
  desktop grid.
- **Alternatives considered:** making every desktop page responsive (large change across 60+ pages,
  and offline caching of many routes); a second Next.js app (a separate deployment, against the
  "no separate backend" spirit and Principle VII).

## R3. The service worker: shell, updates and alerts

- **Decision:**
  - Extend the existing hand-written service worker (feature 002 alerts) instead of adding a service
    worker library. Its source moves to `apps/web/sw/sw.js`; a small script
    (`apps/web/scripts/build-sw.mjs`, run before `dev` and `build`) writes `public/sw.js` with the
    build version inside. Every release therefore changes the worker's bytes, and browsers notice it
    even when the page that registers it is an old cached copy.
  - **Caches**, named with the build version:
    - on install: the `/m` shell page, an offline fallback page, and the `/_next/static/*` files
      the shell page references
    - at runtime: other `/_next/static/*` files, the icons and fonts, cache first (file names are
      hashed and never change)
    - navigations under `/m`: the cached shell first, so the app opens at once on any connection
      (SC-002); the shell renders the right screen from the URL
    - in development (`npm run dev`), navigations and static files go to the network first and use
      the cache only offline, so developers never run stale code
    - `/api/*`, sign-in pages and anything else: not handled by the service worker, never cached
  - **Registration and updates:**
    - The phone shell and the sign-in page on phone-sized screens register `/sw.js` with
      `updateViaCache: 'none'` and ask for an update check each time the app is opened or shown
      again. Desktop pages register it only when alerts are turned on, as in 002.
    - The server sends `sw.js` with `Cache-Control: no-cache` and a strict
      `Content-Security-Policy`.
    - A new version installs in the background. It takes over at once when the app starts with it
      already waiting, when the app goes to the background, or within 10 seconds of opening if
      nothing has been typed; never in the middle of typing.
    - Drafts live in IndexedDB (R4), so the reload never loses them. The old caches are deleted, and
      the app shows "Updated" once (FR-005).
  - **Alerts:** the existing `push` and `notificationclick` handlers stay; the payload gains the
    alert kind and the target path, which is `/m/chats/{id}` for app devices and `/inbox?c={id}` for
    browsers (R5). A click focuses an open window of the platform and moves it to the chat, or opens
    one.
- **Facts checked:** the Next.js guide registers the worker with `updateViaCache: 'none'` and serves
  `sw.js` with `no-cache` and a script-only CSP; for full offline caching it points to Serwist as one
  option, and offers an experimental `useOffline` hook. ([Next.js PWA guide](https://github.com/vercel/next.js/blob/canary/docs/01-app/02-guides/progressive-web-apps.mdx), [Offline support](https://github.com/vercel/next.js/blob/canary/docs/01-app/02-guides/offline-support.mdx))
- **Rationale:** about 150 lines of service worker cover one route and static assets; the rules stay
  readable and testable, and the 002 alert code keeps working.
- **Alternatives considered:**
  - Serwist (adds a build step and its own precache manifest; more than one route needs)
  - Workbox from a CDN (blocked by our CSP, and a moving dependency)
  - caching API responses in the service worker (shared across sign-ins; R4 keeps data per member
    instead)
  - the experimental `useOffline` hook (experimental config; plain `online`/`offline` events
    suffice for a banner)

## R4. Offline reading, drafts and clearing on sign-out

- **Decision:**
  - Persist the TanStack Query cache for the phone shell to IndexedDB with the official
    `@tanstack/react-query-persist-client` (same major version as `@tanstack/react-query` 5.107) and
    a 40-line IndexedDB persister of our own (no other library).
  - **Per member:** the database is `wbm-app-<userId>`; the cache `buster` is the build version, and
    `maxAge` is 24 hours.
  - **Only an allowlist is kept:**
    - the chat lists of each tab
    - the last 50 items of the last 20 opened chats
    - saved replies and approved templates
    - opened contacts
    - the quick view summary
  - **Drafts:** each chat's draft is kept in the same database, so it survives closing the app,
    losing the connection or an expired session.
  - **Offline:** detected from `navigator.onLine`, the `online`/`offline` events and failed requests;
    the banner shows, send buttons and actions are disabled with a reason. Mutations are never
    persisted or replayed (no offline queue). When the connection returns, the app refetches what is
    on screen.
  - **Never sent twice:** every live chat send (`POST /inbox/conversations/{id}/messages` and
    `/template`, 002) carries a `clientId` made on the phone. The api stores it on the chat item
    (unique per chat), and a send that repeats a known `clientId` answers with the existing item and
    sends nothing. A send cut off by a dropped connection shows *Not sent* with *Retry*, and the
    retry reuses the same `clientId` (FR-019, SC-006).
  - **Opening:** the app remembers the last member's id in `localStorage` (`wbm-app-user`) and opens
    that member's database at once, before `/auth/me` answers (FR-017).
  - **Sign-out:** the app removes this phone's alert device (`DELETE /me/push-devices/{id}`, 002)
    while the session is still valid, unsubscribes the push subscription, deletes the member's
    database, then signs out. If the device call fails (offline), the push service answers 404/410
    for the unsubscribed endpoint and the 002 code deletes the device at the next alert.
  - **A different member signs in:** the previous member's database is deleted before the new
    member's data loads.
  - **An expired session (401):** the database and alerts stay, so drafts survive (spec edge case);
    the app shows the sign-in page and opens the database again only for the same member.
  - Nothing personal sits in the service worker caches, so they stay.
- **Rationale:** reading the last loaded chats offline and keeping drafts is what members need (spec
  US4); keeping data per member in IndexedDB and deleting it on sign-out keeps a shared phone safe.
- **Alternatives considered:**
  - `localStorage` (5 MB, synchronous, blocks the main thread)
  - writing our own dehydrate/hydrate (duplicates TanStack's rules for stale and failed queries)
  - an offline send queue (out of scope: risk of late or duplicate messages)

## R5. Alert kinds and preferences on the 002 alert devices

- **Decision:**
  - `notification_preferences` gains one switch per kind, all on by default, and `hide_message_text`
    (off):

    | Kind | When | Who | 002 equivalent |
    |---|---|---|---|
    | `new_chat` | the first customer message of a new or reopened chat | members who may see the chat | `message` |
    | `my_chat_message` | a later customer message in a chat assigned to the member (taken or assigned) | that member | `message` |
    | `other_chat_message` | a later customer message in a chat that is not the member's (nobody's, or a colleague's) | the other members who may see the chat | `message` |
    | `waiting` | a chat starts waiting for an agent | the 002 routing recipients | `requesting` |
    | `assigned` | a chat is assigned or transferred to the member | that member | `transferred` |
    | `mention` | a colleague mentions the member in a note | that member | `mention` |

  - Each customer message gives each member at most one alert, of the first kind that applies in the
    order `new_chat`, `my_chat_message`, `other_chat_message`; the member's switch for that kind
    decides. With every switch on, members get the same alerts as in 002, so nobody silently loses
    one.
  - The worker's notify processor (002) picks the kind and filters recipients by their switches. The
    002 rule stays: members with an open live event stream (the app in front, or a dashboard tab)
    get no push.
  - With *hide message text*, the alert says "New message" (or the event) with the contact's name, or
    the masked phone for roles that see masked phones; never the message.
  - The preview stays at 80 characters (002), within the spec's 100.
  - `push_devices` gains `kind` (`APP` or `BROWSER`) and `platform` (`android`, `ios`, `desktop`),
    sent by the page when it subscribes. The kind is `APP` when the page runs in display mode
    `standalone`, which decides the target path of R3.
  - **iPhone:** *Turn on alerts* is offered only inside the installed app, and only after a tap, as
    Apple requires; in Safari the page explains the home-screen step instead. A denied permission is
    final on iOS, so the page first explains what alerts are for.
  - The 5-device limit and per-device pause of 002 stay.
- **Facts checked:**
  - iOS/iPadOS 16.4 added Web Push for Home Screen web apps, and the permission request must follow a
    direct user interaction. ([WebKit: Web Push for Web Apps on iOS and iPadOS](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/))
  - Push permission cannot be requested from a Safari tab on iOS; the site must be on the Home Screen
    and open standalone; after *Don't Allow* iOS does not ask again for that web app; removing the
    icon deletes its data and subscription. ([OneSignal: Web push for iOS](https://documentation.onesignal.com/docs/web-push-for-ios), [Pushpad: iOS requirements](https://pushpad.xyz/blog/ios-special-requirements-for-web-push-notifications))
- **Rationale:** the spec's four kinds (FR-011), the rest of the 002 message alert and the 002
  mention alert keep today's behaviour by default while letting each member quiet what they do not
  need.
- **Alternatives considered:** changing the 002 `message` alert to "my chats only" for everyone
  (would silently remove alerts members rely on); per-device switches (more settings, little value;
  the per-device pause already exists).

## R6. Importing phone contacts

- **Decision:**
  - **Picking:** where `navigator.contacts.select` exists, the app asks for `['name', 'tel']` with
    `multiple: true` after a tap. Today that is Chrome on Android; elsewhere the button is replaced
    by *Import a contact card file*.
  - **Contact card files:** `<input type="file" accept=".vcf,text/vcard,text/x-vcard">`, parsed in the
    browser by a parser in `@wbm/shared` (no dependency):
    - versions 2.1, 3.0 and 4.0
    - line unfolding; `FN` with `N` as a fallback; every `TEL` with its types
    - 2.1 `ENCODING=QUOTED-PRINTABLE` with `CHARSET`
    - everything else ignored
  - **Only names and phone numbers leave the phone.** Before importing, the app shows each number
    with its name and its result from a dry run of the same route (`dryRun: true`, nothing written).
  - **New route `POST /contacts/phone-import`** (up to 1,000 people per call, `contacts.manage`):
    - checks each number with the default country rules
    - matches existing contacts and never lowers their consent
    - creates new ones with the lead source kind `IMPORT`, the label "Phone contacts"
    - when the member confirmed consent, applies the 001 import rule (`recordImportOptIns`, consent
      source `IMPORT`, note "Phone contacts import, confirmed by <member>"): new contacts and
      existing contacts with unknown consent become opted in; opted-out contacts never change
    - without the confirmation, new contacts get consent `UNKNOWN` and existing ones keep theirs
    - answers the imported, matched and skipped counts, with each skipped number and its reason
  - Audit `contacts.phone_imported` with the counts and whether consent was confirmed, never the
    people.
- **Facts checked:**
  - The Contact Picker API is available from Chrome 80 on Android M or later, needs a secure
    top-level context and a user gesture, and is marked experimental by MDN; no source shows Safari
    support, so iOS is treated as unsupported. ([Chrome: A contact picker for the web](https://developer.chrome.com/docs/capabilities/web-apis/contact-picker), [MDN: Contact Picker API](https://developer.mozilla.org/docs/Web/API/Contact_Picker_API))
  - Android and Samsung phones commonly export vCard 2.1 with `ENCODING=QUOTED-PRINTABLE` and
    `CHARSET` for non-ASCII names, while iCloud and Google Contacts export 3.0 (UTF-8); iPhone exports
    whole address books from iCloud Contacts rather than the Contacts app. These come from vendor
    blogs, so the parser accepts all three versions instead of relying on one. ([vCard 2.1 vs 3.0 vs 4.0](https://univik.com/blog/vcard-21-vs-30-vs-40-differences/), [Convert vCard version](https://univik.com/blog/convert-vcard-version/))
- **Rationale:** picking is the least intrusive way to read the address book; parsing in the browser
  keeps everything except names and numbers on the phone.
- **Alternatives considered:**
  - uploading the vCard file to the server (sends more personal data than needed)
  - the 001 CSV import job (asynchronous and file-based; picked contacts are few and need an
    immediate answer)
  - a vCard library (small format; our parser covers what phones export)

## R7. A broadcast from the phone

- **Decision:**
  - The phone wizard calls the existing 001 campaign routes (create, estimate, launch, schedule):
    - number and approved template
    - audience: a saved segment (`SEGMENT`), one tag (`FILTER`), or all opted-in contacts
      (`ALL_OPTED_IN`)
    - variables: contact field, attribute, global attribute or fixed text, with fallbacks
    - the estimate and *Send now* or *Schedule*
  - Templates that need what the phone steps do not offer are saved as drafts with *Finish on a
    computer*: media headers from a file, carousel cards, offers, authentication templates, and
    uploaded lists.
  - `campaigns.started_in_app` (boolean) is set when the request says `startedInApp: true`; the web
    list shows a small "Started in the app" label.
- **Rationale:** one campaign engine, with the same checks, limits and audit; the phone only offers
  the common cases.
- **Alternatives considered:** a separate "quick broadcast" endpoint (a second launch path to keep in
  line with every campaign rule).

## R8. Quick views

- **Decision:**
  - One read route, `GET /app/summary?range=today|7d`, returns the sections the member may see,
    with the web pages' permissions: campaigns, drips and ads need `campaigns.view` (every role has
    it), AI agents need `ai.manage`. It calls the existing services' report queries:
    - **campaigns:** running and scheduled lists; sent, delivered, read, replied (009 definition)
      and failed
    - **drips:** in it now, finished, left
    - **ads:** spend against the monthly cap, chats and leads
    - **AI agents:** conversations, answered and handed over
  - Times use the company time zone.
  - Pause and resume use the existing routes and confirmations, so the audit stays the same; each
    item's `canPause` says whether the member holds the permission that route requires (for
    campaigns, `campaigns.launch`).
- **Rationale:** one request per open on a phone connection; numbers match the web because the same
  queries make them (SC-009).
- **Alternatives considered:** calling every list route from the phone (four to eight requests on a
  slow connection); new aggregate tables (duplicated numbers that can drift).

## R9. Security and privacy on phones

- **Decision:**
  - The same session cookie, CSRF header, roles and two-factor sign-in (010); sessions keep their
    7-day and 12-hour limits; no "remember me".
  - Phones are masked by role in every phone screen and alert. *Call* is shown only to roles that see
    full numbers (`phones.full`); the dialler gets the number only when tapped.
  - Data on the phone (R4) is per member and removed on sign-out; the service worker never caches
    API answers; alert payloads carry no phone numbers for masked roles and never codes or secrets.
  - The phone contact import sends only picked names and numbers and records consent with the member
    (R6).
- **Rationale:** a phone is easier to lose or share than an office computer.

## R10. Testing approach

- **Decision:**
  - **Unit:**
    - the vCard parser (2.1 quoted-printable, 3.0, 4.0, folding, several numbers)
    - alert kind and recipient decisions with preferences
    - the cache allowlist and per-member naming
    - install and display-mode helpers
    - phone number checks for the import
  - **Integration:**
    - each alert kind and preference with the fake push sender (002)
    - device kinds and target paths
    - repeated `clientId` sends answered once
    - the phone import (dry runs, consent confirmed or not, matching, never lowering consent, audit)
    - the summary route against the web numbers
    - `startedInApp` on campaigns
  - **Contract:** the new routes and the changed 001 and 002 schemas.
  - **Playwright e2e (Chromium, phone emulation):**
    - the manifest is served and valid, and the service worker registers
    - the shell opens offline (`context.setOffline(true)`) with the last loaded chats and the banner
    - live chat on a 360-pixel viewport without sideways scrolling (`scrollWidth <= clientWidth`)
    - alert preferences
    - quick views with pause and resume
    - a phone broadcast
    - contacts and a vCard import
  - **Not testable in CI:** real iPhone install and push (no iOS in CI). They go to the release
    checklist with a real Android phone check.
- **Rationale:** the same layers as 001–010.

## R11. Observability

- **Decision:**
  - **New metrics:**
    - `wbm_push_alerts_total{kind,result}` (`sent`, `failed`, `gone` when the browser dropped the
      subscription)
    - `wbm_push_devices{kind}` (a gauge refreshed on scrape)
    - `wbm_phone_imports_total{result}`
  - **New alert `WbmPushFailing`:** more than 20% of alerts failed in 15 minutes, with at least 20
    sent.
  - Logs keep masking phones and never log alert text.
- **Rationale:** alerts are the app's main promise (SC-003); failures must show before members
  complain.
