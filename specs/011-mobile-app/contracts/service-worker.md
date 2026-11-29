# Contract: The App's Service Worker and Alert Payloads

**Feature**: 011 (US1, US3, US4; research R3, R5) | **File**: `apps/web/public/sw.js` (extends feature 002)

## 1. Registration

- `public/sw.js` is written by `apps/web/scripts/build-sw.mjs` (before `dev` and `build`) from
  `apps/web/sw/sw.js`, with the build version inside, so each release changes the worker's bytes.
- The phone shell (`/m`) and the sign-in page on phone-sized screens register `/sw.js` with scope
  `/` and `updateViaCache: 'none'`, and call `registration.update()` each time the app is opened or
  shown again. Desktop pages register it only when alerts are turned on, as in 002.
- `GET /sw.js` answers `Content-Type: application/javascript; charset=utf-8`,
  `Cache-Control: no-cache, no-store, must-revalidate` and
  `Content-Security-Policy: default-src 'self'; script-src 'self'`.

## 2. Caches

| Cache | Contents | Strategy |
|---|---|---|
| `wbm-shell-<v>` | `/m` (the shell page) and `/m/offline` | filled on install; navigations under `/m` get the cached shell first (in development: the network first, this cache offline) |
| `wbm-static-<v>` | `/_next/static/*`, `/app-icon/*`, fonts | filled on install with the files the shell references, then at runtime; cache first (in development: the network first) |

- The worker answers only the two rows above (same-origin `GET` requests). Every other request,
  including `/api/*`, sign-in pages and the desktop pages, goes to the network untouched and is never
  cached.
- On activation, caches whose version is not `<v>` are deleted.
- A new version takes over at once when the app starts with it already waiting, when the app goes
  to the background, or within 10 seconds of opening if nothing has been typed; never in the middle
  of typing. The page sends `SKIP_WAITING`, reloads on `controllerchange` and shows "Updated" once
  (it compares the version it last saw).

## 3. Alert payload (from the worker, feature 002 push)

```json
{ "title": "Sara Khan", "body": "Is the blue sofa available?", "url": "/m/chats/0190…", "tag": "chat-0190…", "kind": "my_chat_message" }
```

- `kind`: one of `new_chat`, `my_chat_message`, `other_chat_message`, `waiting`, `assigned`, `mention`.
- `url`: `/m/chats/{id}` for `APP` devices and `/inbox?c={id}` for `BROWSER` devices.
- `title`: the contact's name, or the masked phone for roles that see masked phones, or the event
  ("Waiting for an agent", "Chat transferred to you").
- `body`: at most 80 characters; with *hide message text* it never contains the message ("New
  message").
- `tag`: `chat-{id}`, so a newer alert for the chat replaces the older one.

## 4. Clicks

- `notificationclick` closes the alert, then:
  1. focuses an open window of the platform, preferring one on the same part (`/m…` for app targets,
     `/inbox…` for browser targets), and moves it to `url`
  2. otherwise opens a new window on `url`
- Only same-origin paths starting with `/` are followed; anything else falls back to `/m` (APP) or
  `/inbox` (BROWSER).

## 5. Messages between the page and the worker

| From | Message | Meaning |
|---|---|---|
| page | `{ type: 'VERSION?' }` | the worker answers `{ type: 'VERSION', version }` |
| page | `{ type: 'SKIP_WAITING' }` | the waiting worker takes over |
| worker | `{ type: 'UPDATED', version }` | sent to windows after a new version activates |

The worker holds no personal data, so signing out needs no message to it; the page removes its own
IndexedDB data and the push subscription (research R4).
