# Quickstart: Installable Mobile App for the Team

**Feature**: `011-mobile-app` | **Date**: 2026-11-28

## 1. Run it locally

Everything from the 010 quickstart. There are no new settings:
- The app name on the home screen is the existing `APP_NAME` (default "WhatsApp Platform"); the web
  app now reads it too.
- Alerts keep using the 002 push keys (`WEB_PUSH_PUBLIC_KEY`, `WEB_PUSH_PRIVATE_KEY`,
  `WEB_PUSH_SUBJECT`).

```powershell
docker compose up -d          # Postgres, Redis, MinIO
npm run dev:mock-meta         # mock Graph API and the inbound CLI
npm run dev                   # api, worker and web
```

Installing and alerts need a secure address:
- `http://localhost:3000` counts as secure on the same computer.
- **Android phone:**
  1. Connect it over USB and open `chrome://inspect` → *Port forwarding* `3000 → localhost:3000` on
     the computer.
  2. Open `http://localhost:3000/m` in Chrome on the phone.
- **iPhone:** use an HTTPS address that reaches the computer (a tunnel, or a staging server). iPhone
  alerts work only after *Share → Add to Home Screen*, on iOS 16.4 or later.

## 2. Try each story

1. **US1 Install and sign in:**
   - Open `/m` on a phone. Android: tap *Install app*. iPhone: follow the steps shown, then open the
     app from the home screen.
   - Sign in (with a 2FA member too): the app lands on *Chats*.
   - Deploy a new build (or restart `npm run dev` with a changed file), close and reopen the app: it
     shows "Updated".
2. **US2 Live chat:**
   - Send a customer message with `npm run mock:inbound -- --from +971501234567 --phone-number-id <id> --text "Hello"`.
   - In *Chats* reply with text, "/" for a saved reply, a camera photo and, after the window
     closes, a template.
   - Add a note, take over, transfer and resolve.
3. **US3 Alerts:**
   - *More → Alerts*: turn alerts on, then turn off *Messages in other chats*.
   - Close the app, send customer messages and transfer a chat to yourself from a computer; tap an
     alert and land in the chat. Turn on *Hide message text* and check the next alert.
4. **US4 Offline:**
   - Open a few chats, switch the phone to airplane mode and reopen the app: the banner shows, the
     chats can be read, sending is disabled.
   - Type a draft, switch the connection back, send it.
5. **US5 Quick views:** *Results*: compare campaigns, drips, ads and AI agents with the web pages;
   pause and resume a campaign.
6. **US6 Broadcast:** *Results → New broadcast*: choose a template, a segment, map one variable to
   the name and one to fixed text, check the estimate and send.
7. **US7 Contacts:**
   - *Contacts*: search, open a profile, tap *Call* and *Chat*.
   - *Import from phone* (Android picks contacts; elsewhere choose a `.vcf` file), with and without
     the consent confirmation.

## 3. Tests

```powershell
npm run test -w @wbm/shared                         # unit: vCard parser, alert kinds, cache limits
npm run test -w @wbm/api -- alert phone-import      # unit: alert decisions, phone import checks
npm run test:integration -w @wbm/api -- alerts phone-import app-summary campaigns-app
npm run test:contract -w @wbm/api -- app
npm run test:e2e -w @wbm/web -- app-us              # phone emulation: install files, offline shell, chats, alerts, results, broadcast, contacts
```

Docker is not running on the development machine, so integration, contract and e2e runs happen in
CI. iPhone install and alerts cannot run in CI; they are checked by hand (section 4).

## 4. Before going live (release checklist, written with the tasks)

- **Address:** the production web address is HTTPS (installing and alerts need it).
- **App name and icon:** set `APP_NAME` for the web app too; check the icon on an Android home screen
  and an iPhone home screen.
- **Real phones:**
  - Android (Chrome): install, sign in with 2FA, receive each alert kind with the app closed, open
    from an alert, read offline.
  - iPhone (iOS 16.4+): add to the home screen, turn on alerts from the installed app, receive and
    open an alert.
- **Phone contacts:** import from an Android address book and from an iPhone/iCloud `.vcf` export
  with non-Latin names.
