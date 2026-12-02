# Data Model: Responsive, Professional Redesign of the Whole Platform

**Feature**: 012-responsive-redesign | **Date**: 2026-11-30

There is **no database change**. The entities below are the design guide (code and documentation),
the screen inventory that the screen check reads, and two read-only API shapes built from existing
tables.

## 1. Design tokens (`apps/web/src/app/globals.css`, documented in contracts/design-guide.md)

| Group | Tokens | Rule |
|---|---|---|
| Color | `--ink`, `--ink-foreground`, `--primary`, `--primary-foreground`, `--primary-soft`, `--primary-bright`, `--coral`, `--accent` (the soft hover surface), `--ai`, `--ai-foreground`, `--background`, `--card`, `--muted`, `--muted-foreground`, `--border`, `--input`, `--ring`, `--success`, `--warning`, `--warning-text`, `--danger`, `--info`, `--chart-1…5` | OKLCH values from research R1. Every text/background pair used in components is listed in the contrast test with its minimum ratio (4.5 for text, 3 for large text and UI). |
| Type | `--font-sans` (Inter), `--font-display` (Plus Jakarta Sans), `--text-display`, `--text-h1`, `--text-h2`, `--text-h3`, `--text-body`, `--text-small` | The fluid sizes from R2. Inputs are at least 16 px on phones. |
| Space | Tailwind's 4 px scale | Page gutters: 16 px on phones, 24 px on tablets, 32 px from `lg`. |
| Radius | `--radius-sm` 6 px, `--radius-md` 10 px, `--radius-lg` 14 px, `--radius-xl` 20 px | Buttons and inputs md, cards lg, sheets and dialogs xl. |
| Elevation | `--shadow-1` (rest), `--shadow-2` (hover/raised), `--shadow-3` (popovers, sheets) | Tinted with ink, never pure black. |
| Breakpoints | `sm` 640, `md` 768, `lg` 1024, `xl` 1280, `desk` 1440, `wide` 1920 | The spec's ranges (FR-002). |
| Motion | `--dur-fast` 150 ms, `--dur-base` 220 ms, `--dur-page` 260 ms, `--dur-max` 600 ms, `--ease-in` `cubic-bezier(0.22,1,0.36,1)`, `--ease-standard` `cubic-bezier(0.4,0,0.2,1)` | All reduced to 0 under `prefers-reduced-motion: reduce`, except opacity. |

## 2. Status map (`apps/web/src/lib/design/status.ts`)

One entry per status value: `{ tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral' | 'ai', label: string, icon?: LucideIcon }`.

| Domain | Values (from existing enums and types) |
|---|---|
| Message | PENDING, QUEUED, SENDING, SENT, DELIVERED, READ, FAILED, SKIPPED, CANCELLED, EXPIRED |
| Campaign | DRAFT, SCHEDULED, RUNNING, PAUSED, COMPLETED, CANCELLED, FAILED |
| Chat | ACTIVE (Open), REQUESTING (Waiting for agent), INTERVENED (Taken), history (Past) |
| Drip, ad, date automation | their 005, 007 and 010 states |
| Payment | 008 request statuses |
| Template | APPROVED, PENDING, REJECTED, PAUSED, DISABLED |
| Number quality | GREEN, YELLOW, RED, UNKNOWN |
| Consent | OPTED_IN, OPTED_OUT, UNKNOWN |

**Validation**: a unit test walks the shared enums and the web types and fails if a value has no
entry. One label per value: existing labels are kept where tests read them, such as "Running",
"Taken" and "Waiting for agent".

## 3. Layout patterns and the screen inventory (`apps/web/e2e/screens-inventory.ts`)

| Pattern | Phones (< 640) | Tablets (768–1023) | Laptops and up (≥ 1024) | Wide (≥ 1920) |
|---|---|---|---|---|
| **A** Auth | card only, illustration on top | card + illustration side by side | split: brand panel + form | same, centred, capped at 1440 px |
| **L** List | header, filters in a sheet, cards | table in its own scroll box, sticky first column | full table | table + filter side panel |
| **D** Detail | stacked sections, tabs scroll sideways inside their strip | two-column summary | summary grid + sections | three columns |
| **F** Form | one column, StickyActions | one column, wider | two columns where grouped | capped at 960 px, centred |
| **W** Wizard | compact step indicator, one column, StickyActions | same, wider | stepper + form (+ preview when it has one) | stepper + form + preview |
| **P** Panes | one pane at a time, back via URL | two panes; the third as a sheet | all panes from `xl` (three-pane chat) | all panes, wider list |
| **C** Canvas | read-only canvas with zoom, steps in a sheet | canvas + inspector sheet | canvas + inspector panel | canvas + inspector + mini-map |
| **H** Home | cards in one column, charts full width | two columns | grid of 3–4 | grid of 4–6 |
| **G** Guide | text column with reveal-on-scroll | same | text + table of contents | same |
| **X** Print | screen view follows F; print view without the app frame | | | |

**Inventory** (route → pattern). Detail routes take their ids from data created by the other e2e
projects, or from the first link of their list page.

| Area | Screens |
|---|---|
| Sign-in and team | `/login` A · `/invite/[token]` A · `/account/notifications` F · `/account/two-factor` F · `/settings/team` L · `/settings/security` F · `/settings/audit` L · `/settings/api-keys` L |
| Home (new) | `/` H · `/settings/design` G (admins) · not found and error pages A |
| Campaigns | `/campaigns` L · `/campaigns/new` W · `/campaigns/[id]` D · `/campaigns/[id]/report` D · `/campaigns/retries` L · `/campaigns/api` L · `/campaigns/api/[id]` D · `/campaigns/chat-links` L · `/campaigns/chat-links/[id]` D · `/campaigns/chat-links/[id]/poster` X · `/tools/whatsapp-link` P |
| Contacts | `/contacts` L · `/contacts/[id]` D · `/contacts/import` W · `/contacts/segments` L · `/contacts/segments/[id]` P · `/settings/attributes` L · `/settings/global-attributes` L · `/settings/automatic-tags` L |
| Templates | `/templates` L · `/templates/new` P · `/templates/[id]` D · `/templates/samples` L |
| Live chat | `/inbox` P · `/inbox/team` D · `/settings/saved-replies` L · `/settings/media-library` L · `/settings/live-chat` F |
| Automation | `/flows` L · `/flows/[id]` C · `/drips` L · `/drips/[id]` D · `/automations` L · `/automations/[id]` F · `/settings/keywords` L |
| AI | `/ai-agents` L · `/ai-agents/[id]` P · `/ai-usage` D · the assistant panel (sheet on phones) |
| Reports | `/reports` D · `/api-messages` L |
| Ads | `/ads` L · `/ads/new` W · `/ads/[id]` D · `/ads/connect` W · `/ads/audiences` L · `/ads/lead-forms` L · `/ads/lead-forms/[id]` P |
| Commerce | `/payments` L · `/payments/[id]` D · `/payments/gateway` F · `/payments/settings` F · `/catalog` P · `/forms` L · `/forms/[id]` P · `/forms/[id]/answers` L |
| Integrations | `/integrations/stores` L · `/integrations/stores/[id]` D · `/settings/webhooks` L · `/settings/webhooks/[id]` D · `/website-button` L · `/website-button/[id]` P · `/settings/one-time-codes` F |
| Numbers | `/settings/numbers` L · `/numbers/connect` W · `/numbers/[id]/profile` F · `/numbers/guides/[guide]` G · `/settings/rate-card` L |
| Phone app (011) | `/m/chats`, `/m/chats/[id]`, `/m/contacts`, `/m/contacts/[id]`, `/m/contacts/import`, `/m/results`, `/m/results/broadcast`, `/m/more`, `/m/more/alerts`, `/m/offline` (the phone app's own layouts, checked at 320–834 px) |
| Public | API link pages (unknown, expired, limited) · the website chat button (default style, checked inside a test page) |

**Shared frame rules:**
- The settings sub-menu is a side list from `lg`, and a scrolling chip strip below it.
- The campaigns sub-links (retry rounds, API campaigns, chat links) follow the same rule.

## 4. Overview figures (read-only, `packages/shared/src/overview.ts`)

`OverviewRange` = `today` | `7d` | `30d`. Days are local days in the company's time zone:
- `today`: from local midnight until now;
- `7d` and `30d`: the last 7 or 30 local days, including today.

| Section | Fields | Source (existing) | Shown with |
|---|---|---|---|
| `messages` | `totals {sent, delivered, read, replied, failed}`, `days[] {day, sent, delivered, read, replied, failed}` | 009 report service: the overview totals and days | `reports.view` |
| `chats` | `open`, `waiting`, `taken` | 002 conversation counts | `inbox.view` |
| `campaigns` | `running`, `scheduled`, `totals {sent, delivered, read, replied, failed}` | 011 summary pieces, with a date range | `campaigns.view` |
| `drips` | `active`, `enrolled`, `finished` | 011 summary pieces | `campaigns.view` |
| `ads` | `active`, `chats`, `spendMinor`, `currency` | 011 summary pieces (007 results) | `campaigns.view` |
| `ai` | `conversations`, `replies`, `handedOver` | 011 summary pieces (004) | `ai.manage` (as in 011) |
| `payments` | `paidCount`, `paidMinor`, `currency` | 008 payments summary totals | `payments.view` |
| `numbers` | `[{id, label, tier, quality}]` | 001 numbers (`messaging_limit_tier`, `quality_rating`) | `numbers.view` |

**Rules:**
- A section the member may not see is **absent**, not zero.
- Totals equal the detail pages' totals for the same local range (SC-009).
- Full phone numbers never appear; only number labels.

## 5. First-steps status (read-only)

| Field | Done when (existing data) |
|---|---|
| `numberConnected` | a WhatsApp number with status connected |
| `templateApproved` | an approved template |
| `contactsAdded` | at least one contact |
| `campaignSent` | a campaign was launched, or an API message was sent |
| `teamInvited` | more than one active member |
| `chatReplied` | a live chat message from a member |
| `done` | all of the above |

Hiding the guide is per member and per browser: `localStorage['wbm-first-steps-hidden-<userId>'] =
'1'`. It is not stored on the server.
