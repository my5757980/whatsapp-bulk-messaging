# Data Model: Installable Mobile App for the Team

**Feature**: 011-mobile-app | **Date**: 2026-11-28 | **Research**: [research.md](./research.md)

No new tables. Four existing tables gain columns; one enum and one audit action are added. One
migration: `20261219000000_mobile_app`. Data kept on the phone is described in §4 because the plan
depends on its shape, although it never reaches the server.

## 1. Changed tables

### `push_devices` (feature 002)

| Column | Type | Notes |
|---|---|---|
| `kind` | `PushDeviceKind` NOT NULL DEFAULT `BROWSER` | `APP` when the page subscribed from the installed app (display mode `standalone`), otherwise `BROWSER` (R5). Decides the alert's target path. |
| `platform` | `varchar(12)` NULL | `android`, `ios`, `desktop` or `other`, from the page at subscription time; shown in the device list. |

- Existing rules stay: at most 5 devices per member; `paused`; a device the push service reports as
  gone (404/410) is deleted.
- New enum `PushDeviceKind`: `BROWSER`, `APP`.

### `notification_preferences` (feature 002)

| Column | Type | Default | Alert kind (R5) |
|---|---|---|---|
| `alert_new_chat` | boolean NOT NULL | true | the first customer message of a new or reopened chat |
| `alert_my_chat_message` | boolean NOT NULL | true | a later customer message in a chat assigned to the member |
| `alert_other_chat_message` | boolean NOT NULL | true | a later customer message in a chat that is not the member's (nobody's or a colleague's) |
| `alert_waiting` | boolean NOT NULL | true | a chat starts waiting for an agent |
| `alert_assigned` | boolean NOT NULL | true | a chat is assigned or transferred to the member |
| `alert_mention` | boolean NOT NULL | true | a colleague mentions the member |
| `hide_message_text` | boolean NOT NULL | false | alerts show the event and contact, never the message |

- A member without a row gets every default (as 002 does for `sound_enabled`).
- Preferences apply to all the member's devices; each device can still be paused (002).

### `chat_messages` (feature 002)

| Column | Type | Notes |
|---|---|---|
| `client_id` | `uuid` NULL | Made by the phone for each live chat send (R4). Unique per chat (a unique index on `(conversation_id, client_id)`; rows without one never clash, since NULLs are distinct); a send that repeats a known `client_id` answers with the existing item and sends nothing. |

### `campaigns` (feature 001)

| Column | Type | Notes |
|---|---|---|
| `started_in_app` | boolean NOT NULL DEFAULT false | Set when the campaign was created from the phone wizard (`startedInApp: true`, R7). Only shown as a label; it changes no rule. |

## 2. Audit actions

| Action | Target | Metadata |
|---|---|---|
| `contacts.phone_imported` | `contacts` (no id) | `{ from: 'PICKER' \| 'VCARD', people, imported, matched, skipped, consentConfirmed }`, never names or numbers |

Existing actions cover everything else: pauses and resumes (`campaign.paused`, the drip, ad and agent
actions), campaign launches, sign-ins.

## 3. Rules on existing records

- **Phone contact import** (R6) writes ordinary `contacts` rows:
  - New contacts get `lead_source_kind = IMPORT`, `lead_source = 'Phone contacts'` (010 helper).
  - With the member's confirmation, the 001 import rule applies (`recordImportOptIns`): new contacts
    and existing contacts with consent `UNKNOWN` become `OPTED_IN` with source `IMPORT`, the time,
    the member and the note "Phone contacts import, confirmed by <member name>", each with its
    `consent_events` row; `OPTED_OUT` contacts never change.
  - Without it, new contacts get `UNKNOWN` and existing contacts keep their consent.
  - An existing contact (same E.164 number) keeps its name, tags and lead source; its name is filled
    only when it had none.
  - Each picked person may give up to 10 numbers; each valid mobile number becomes or matches one
    contact. Landlines, invalid numbers and duplicates within the same import are skipped with a
    reason (`invalid`, `not_mobile`, `duplicate_in_import`).
  - Limits: up to 1,000 people per request, names up to 120 characters, numbers up to 30 characters
    before checking.
  - A dry run (`dryRun: true`) answers the same checks for the preview, writes nothing and is not
    audited.
- **Alerts** (R5) read `notification_preferences` and `push_devices` at send time; nothing new is
  stored per alert.

## 4. Data on the phone (never sent to the server)

IndexedDB database `wbm-app-<userId>`, created by the phone shell (R4):

| Store | Key | Value | Limits |
|---|---|---|---|
| `query-cache` | `client` | the persisted TanStack Query client (allowlisted queries only) | `maxAge` 24 h; `buster` = build version |
| `drafts` | conversation id | `{ text, updatedAt }` | kept until sent or signed out |

- **Allowlisted queries:**
  - the inbox lists of each tab
  - the items of the last 20 opened chats (their last 50 items)
  - saved replies, approved templates, opened contacts, the app summary
- **Deleted** on sign-out and when a different member signs in on the phone. An expired session
  (401) keeps it for the same member, so drafts survive.

Cache Storage (service worker, R3) holds only the `/m` shell, the offline page, static build files
and icons, named `wbm-shell-<version>` and `wbm-static-<version>`; never API answers.

## 5. Shared code (`packages/shared`)

| Module | Contents |
|---|---|
| `mobile/vcard.ts` | `parseVCards(text)` → `Array<{ name: string \| null; phones: Array<{ value: string; types: string[] }> }>`; versions 2.1, 3.0, 4.0; unfolding; quoted-printable with charset |
| `mobile/alerts.ts` | `ALERT_KINDS`, labels, defaults, and `wantsAlert(prefs, kind)` |
| `mobile/app.ts` | the persist allowlist, cache limits, and the phone import limits |

## 6. Migration

`20261219000000_mobile_app`:
- `CREATE TYPE "PushDeviceKind" AS ENUM ('BROWSER', 'APP')`
- `push_devices`: `kind`, `platform`
- `notification_preferences`: the seven columns with defaults (existing rows get the defaults)
- `chat_messages`: `client_id` and its unique index
- `campaigns`: `started_in_app`

The change is additive; rolling back drops the columns and the type.
