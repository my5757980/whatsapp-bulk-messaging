# AiSensy Feature Inventory vs Our Platform (2026-11-19)

**Goal:** list every AiSensy capability that public sources show, with the documented flow, and map each one to our platform. Then plan the features still missing, so that functional parity is complete.

**Method and boundaries:**
- Public sources only: the sitemap of 735 public URLs captured on 2026-11-16 (30 feature pages, 113 tutorials, product, integration and pricing pages), plus 31 pages read on 2026-11-19 (sources at the end).
- No logging in, decompiling, scraping or API probing. AiSensy's Terms forbid them.
- We match **behaviour and flow, with our own design and wording**. Constitution Principle II forbids copying their screens, text or assets.
- Where a page leaves a detail out, we choose a sensible default and mark it "default". Nothing undocumented is claimed as "identical".

**Status legend:**
- ✅ built (features 001 to 010)
- 🟡 partly built
- ❌ missing
- ➖ not applicable to a single company running its own WhatsApp account

---

## 1. Account, numbers and WhatsApp setup

| # | AiSensy capability (documented flow) | Our status | Planned in |
|---|---|---|---|
| 1.1 | Connect a WhatsApp Business number (they use Meta "Log in with Facebook" Embedded Signup; needs Meta Tech Provider status) | ✅ A guided connection wizard: paste a system-user token once, pick the account and number, and each check (permissions, expiry, registration and PIN, display name, quality, limit, app subscription, webhook address) shows a fix; it registers the number and subscribes the app on request, and ends with a test message (006). The manual form stays. | 006 Integrations. Embedded Signup only if the company becomes a Tech Provider ➖ |
| 1.2 | Quality rating and messaging-limit tier (250 → 2K → 10K → 100K → unlimited) shown, with upgrade guidance | ✅ Quality, tier and quality webhooks; upgrade guidance text 🟡 | Contacts & settings (guidance) |
| 1.3 | Edit the WhatsApp Business profile: logo (640×640, ≤5 MB), description (≤256), address (≤256), email, vertical/category, website. Owner only. | ✅ Profile editing through Meta, with Meta's limits checked first and the picture sent by Resumable Upload | 010 |
| 1.4 | Display-name verification status, and a free Blue Tick (official business account) application guide | ✅ Display name status with steps when declined, and the blue tick checklist (Meta decides) | 010 |
| 1.5 | Coexistence: the same number used in the WhatsApp Business app and the API, with 6 months of 1:1 chat history synced (beta, partner-enabled) | ➖ Partner-only onboarding today | Revisit if available to direct Cloud API users |
| 1.6 | Migrating from another provider, and downgrading back to the app (guides) | ✅ Two guides on the numbers page, with a typed confirmation to remove a number | 010 |
| 1.7 | Virtual numbers, sold by AiSensy | ➖ A vendor service | – |

## 2. Team, security and settings

| # | Capability | Our status | Planned in |
|---|---|---|---|
| 2.1 | Roles: owner/admin, manager, agent; invite and remove agents | ✅ admin, manager and agent; invitations; deactivation | – |
| 2.2 | Number masking for agents (last 4 digits) | ✅ | – |
| 2.3 | Two-factor authentication for team logins | ✅ Authenticator-app codes, recovery codes, a company requirement, lockout and admin resets | 010 |
| 2.4 | Agent rules: an agent sees and resolves only chats whose contact matches tag or attribute values (for example tag "Demo", or Industry = Ecommerce) | ✅ Agent rules by tags and attribute values | 002 |
| 2.5 | Notification preferences: sound on/off; browser push on up to 5 devices (add, remove, pause) | ✅ Sound, browser push on up to 5 devices, pause per device | 002 |
| 2.6 | Audit trail | ✅ We go further: a full audit log | – |

## 3. Contacts and audience

| # | Capability | Our status | Planned in |
|---|---|---|---|
| 3.1 | Unlimited contacts; CSV import with column mapping; add a single contact | ✅ | – |
| 3.2 | Export contacts | ✅ Streamed CSV of the filtered list or a segment, phones masked by role | 010 |
| 3.3 | Tags (manual) plus automated tags for first message, API and broadcast; bulk add/remove tags on selected contacts | ✅ Bulk add or remove for chosen or all matching contacts; automatic tags by lead source, reply, click and consent | 010 |
| 3.4 | Custom attributes (typed), editable from the profile | ✅ | – |
| 3.5 | **Global attributes**: project-wide values usable in templates and messages | ✅ Global attributes in template variables, replies, flows and AI agent instructions | 010 |
| 3.6 | Fallback values for attributes used in templates | ✅ in variable mapping | – |
| 3.7 | **First Message tags**: a tag with category "First Message" and a list of phrases. Exact-match phrases auto-tag a contact on their first message. Pre-filled messages from links, QR codes and widgets drive it. | ✅ First-message rules set the tag on a contact's first message and can start a flow (003); links and QR codes not yet | 003 Flow builder (QR in Integrations) |
| 3.8 | Lead source: Organic, API, or a custom label on import | ✅ Lead source kinds with an optional label, set when a contact is created | 010 |
| 3.9 | **Segments / lists**: saved audiences built from tags, attributes, campaigns and behaviour (read, replied, clicked) | ✅ Saved segments with behaviour rules, used as campaign and drip audiences | 010 |
| 3.10 | Opt-in/opt-out keyword automation: up to 5 keywords each, configurable response message (template or regular) | ✅ A text or utility template reply for each list, once a day per contact | 010 |
| 3.11 | **Block a contact** ("block all messages"): stops their incoming messages; you can still message them | ✅ Block and unblock from the chat profile | 002 |
| 3.12 | Contact deletion | ✅ with anonymisation | – |
| 3.13 | Payment history on the contact profile | ✅ The contact's Payments tab with requests and chat orders, and payments in the journey (008) | 008 Commerce and payments |

## 4. Templates

| # | Capability | Our status | Planned in |
|---|---|---|---|
| 4.1 | Create and submit marketing, utility and authentication templates; approval status sync (1 min–24 h) | ✅ Marketing, utility and authentication templates are created, submitted and synced (001, 009) | 009 Templates and growth |
| 4.2 | Text, media (image/video/document) headers; quick-reply, URL (dynamic) and call buttons; variables | ✅ | – |
| 4.3 | **Carousel templates**: up to 10 cards, each with an image or video and a card body; per card 2 buttons max (2 CTA, 2 quick replies, or 1+1); media attached when sending | ✅ Carousel templates with 2–10 image or video cards, card texts and up to 2 buttons per card; card media chosen per campaign and uploaded once per number (009) | 009 Templates and growth |
| 4.4 | **Limited-time offer** templates (offer expiry countdown) | ✅ Limited-time offer templates with an offer heading, an optional end time, a copy-code and a website button; the end time and code set per campaign, ended offers not sent (009) | 009 Templates and growth |
| 4.5 | **Authentication / OTP templates** with copy-code button and automation | ✅ Authentication templates with a copy-code or one-tap button, and the code API `POST /api/v1/otp` with its own key permission, a per-phone limit and the code never stored (009) | 009 Templates and growth |
| 4.6 | **Template TTL**: stop delivery attempts after a time window | ✅ A time-to-live per template: Meta's for codes and utility, our queue's for marketing; results show not delivered in time and expired before sending (009) | 009 Templates and growth |
| 4.7 | Media-link templates (media from a URL) | ✅ Campaign header media from a secure web address, one for all or one per recipient, checked before launch (009) | 009 Templates and growth |
| 4.8 | Catalog / product templates (multi-product) | ✅ Catalog and multi-product template buttons, with the products chosen per campaign (008) | 008 Commerce and payments |
| 4.9 | Sample template library (100+ samples by industry) | ✅ 70 original sample templates (60 English, 10 Arabic) by industry, purpose and type, copied into drafts (009) | 009 Templates and growth |
| 4.10 | AI template generator | ❌ | AI agent |
| 4.11 | Template guidelines and broadcast error meanings (help content) | ✅ Guidelines in the template editor, and the meaning and action for every failure reason (009) | 009 Templates and growth |

## 5. Broadcasts and campaigns

| # | Capability | Our status | Planned in |
|---|---|---|---|
| 5.1 | Bulk broadcast to a CSV upload or filtered contacts; personalisation | ✅ | – |
| 5.2 | Scheduler, up to 2 months ahead, time-zone aware | ✅ (no 2-month cap; time zones supported) | – |
| 5.3 | Option to message duplicate numbers in a CSV | ✅ Send to every row: a number on several rows gets one message per row (009) | 009 Templates and growth |
| 5.4 | Throughput per number (their plans: 40–1,000 msg/s) | ✅ Up to 80 msg/s per number (Meta's default). Higher only if Meta upgrades the number. | – |
| 5.5 | **Failed retries**: a "Retry Campaign" toggle per broadcast, up to 3 retries with set delays, all within 24 h; a "Scheduled Retries" section | ✅ Retry rounds per campaign: up to 3, delays of 30 minutes to 12 hours, all within 24 hours of launch; only failures that may pass are retried (Meta's 131049 hold-back never); a Scheduled retries page with cancelling (005) | 005 Campaign growth |
| 5.6 | Campaign analytics: sent, delivered, read, replied, clicked, failed with reasons; budget and cost | ✅ Results show sent, delivered, read, replied with the reply rate, clicked and failed with reasons and cost (001, 005, 009) | 009 Templates and growth |
| 5.7 | **Retargeting** by Read, Replied, Clicked, Delivered (from the campaign tabs) | ✅ Retarget by failed, not read, read, delivered, clicked, not clicked, replied, not replied and held back, with each group's size first (005) | 005 Campaign growth |
| 5.8 | **Click tracking**: URL CTA buttons only; "Clicked" tab with per-user click counts; one-tap retarget of clickers | ✅ A tracked link per recipient on URL buttons and text variables; a Clicked view with first and last clicks and counts, an export, and one-click retargeting of clickers; previews and robots are not counted (005) | 005 Campaign growth |
| 5.9 | **API campaigns**: a named "Live" campaign bound to one template, triggered by API with params, media, tags and attributes; auto-creates contacts | ✅ Named API campaigns with a template, variable mapping, header media, tags, attributes and a daily limit, called by API name; contacts are created on the first call; results per day and an export (006) | 006 Integrations |
| 5.10 | **QR code campaigns**: name, pre-filled message, optional linked flow; "Set Live and generate QR"; download the QR or a printable standee; track Scanned → Replied leads, then export, broadcast or tag them | ✅ Chat links: a short link, QR images (PNG, SVG) and a printable poster of our own design; openings, chats started and new contacts per day; the link's flow and tag; the contacts can be exported or tagged for a campaign (006) | 006 Integrations |
| 5.11 | **Birthday automation**: a date-of-birth attribute; a toggle with send time; "skip opted-out"; a chosen template; analytics. Default: any date attribute. | ✅ Date automations: every year or once, days before or after, send time, skips and results per day | 010 |
| 5.12 | **Drip sequences**: time-based follow-ups after an action | ✅ Drips of up to 10 timed template steps with quiet hours; contacts join by hand or on a tag, an opt-in, an import, the API or a link click, and leave on a reply, a stop tag, an opt-out and more; results per step (005) | 005 Campaign growth |
| 5.13 | Campaign reports download (campaign, user, overview, opt-in/opt-out) | ✅ The campaign export, plus overview, team member and opt-in/opt-out reports with CSV downloads (009) | 009 Templates and growth |
| 5.14 | Meta frequency capping awareness (marketing messages limited per user) | ✅ Meta's per-person marketing limit explained in the wizard, and held-back messages counted in the results (009) | 009 Templates and growth |

## 6. Live chat (team inbox)

| # | Capability (documented flow) | Our status | Planned in |
|---|---|---|---|
| 6.1 | Shared inbox: many agents on one number, real time | ✅ Shared inbox with live updates | 002 |
| 6.2 | **Chat states**: Active (bot handling or new), Requesting (needs a human), Intervened (an agent took over; only that agent sees it), Resolved/Closed (back to the bot) | ✅ Active, waiting for agent, taken and resolved states | 002 |
| 6.3 | **Intervene** and **Resolve** actions; resolving hands the chat back to the bot | ✅ Take over and resolve; resolving hands the chat back to flows and the AI agent | 002 |
| 6.4 | **History**: a chat moves to History 24 h after the user's last message. Agents can't reply there, but can **Send Template** to restart; the chat returns to Active when the user writes. | ✅ Past chats after 24 hours, restarted with a template | 002 |
| 6.5 | **Auto-resolve** after 24 h of inactivity (toggle), so chats aren't stuck with absent agents | ✅ Auto-resolve after 24 hours (toggle) | 002 |
| 6.6 | Manual transfer between agents; manager monitoring | ✅ Transfer between members; the team view for managers | 002 |
| 6.7 | Agent rules (2.4) limit which chats an agent sees | ✅ Agent rules limit the chats an agent sees | 002 |
| 6.8 | Smart filters by tags, campaigns and attributes | ✅ Filters by tags, campaigns and attributes | 002 |
| 6.9 | **Canned messages**: name; type text or media (up to 4,096 chars; *bold*/_italic_); variables ($FirstName, $Name, $MobileNumber, $LastName, custom attributes, and {{1}} filled at send); media from a URL or the media library; personal favourites; insert with "/" or the bookmark icon; max 200 | ✅ Saved replies with variables, parameters and media | 002 |
| 6.10 | **Welcome and off-hours messages**: welcome inside working hours, off-hours outside; template or regular text/image/file; time zone; hours per weekday | ✅ Welcome and off-hours messages with working hours and a time zone | 002 |
| 6.11 | **Chat profile panel**: status, last active, template and session message counts, unresolved queries count, source (Organic/API/custom), first-message tag (editable), campaigns with read ticks, attributes (editable), tags (add/create), **customer journey** (timestamped log of interventions, tag changes, campaigns) | ✅ The chat profile panel with counts, source, journey and blocking | 002 |
| 6.12 | Send payment requests, catalog items and forms from live chat | ✅ Payment requests, one product, product lists, the catalog and forms from a chat; carts become chat orders (008) | 008 Commerce and payments |
| 6.13 | Notification preferences (2.5) and push notifications | ✅ Notification preferences and browser push | 002 |
| 6.14 | Media library (reusable uploaded media) | ✅ The media library | 002 |

## 7. Chatbot flow builder

| # | Capability | Our status | Planned in |
|---|---|---|---|
| 7.1 | Build by drag-and-drop canvas, from a template (60+ by industry), or with an AI generator from a prompt | ✅ Canvas and 6 starter flows of our own (003); a flow drafted from a prompt by the team assistant (004) | 003 |
| 7.2 | **Triggers**: keywords, regex, template-message buttons, QR codes, Click-to-WhatsApp ads | ✅ Keywords, patterns, template buttons and first-message rules (003), QR codes through chat links (006), click-to-WhatsApp ads (007) | 003 |
| 7.3 | **Message nodes**: text/media, reply buttons, list menus | ✅ (003) | 003 Flow builder |
| 7.4 | **Commerce nodes**: product cards, catalog, cart, payments, native forms | ✅ Send products and Send catalog (waiting for the cart), Send form, and Request payment with the cart total (008) | 008 Commerce and payments |
| 7.5 | **Logic**: save answers to attributes; conditions; API request (live data such as order status); time delay; timeout fallback; fallback reply for unknown input | ✅ Questions with validation and retries, attributes, tags, conditions, safe API calls with secrets, delays, timeouts and invalid-answer branches (003) | 003 Flow builder |
| 7.6 | **Request Intervention** node: hands off to live chat (Requesting state) with history | ✅ Hand-over step (003) | 003 Flow builder (with 002) |
| 7.7 | Test on up to 3 test numbers, then set the flow Active | ✅ Up to 3 test numbers run the draft; versions and restore (003) | 003 Flow builder |
| 7.8 | Connect an existing Google Dialogflow bot | ❌ optional | Integrations |

## 8. Commerce: catalog, payments, forms, webviews

| # | Capability | Our status | Planned in |
|---|---|---|---|
| 8.1 | **Catalog**: connect a Meta catalog ("Connect Catalog" / "Manage Catalog"), up to 500 products; products from Shopify | ✅ The Meta catalog connected and copied every hour, commerce settings per number, and filling it from Shopify or WooCommerce (008) | 008 Commerce and payments |
| 8.2 | Product and catalog messages; cart; orders placed in chat | ✅ Product, product list and catalog messages; carts become chat orders with a payment link, sent automatically or after review (008) | 008 Commerce and payments |
| 8.3 | **WhatsApp Payments**: Razorpay, PayU and others; UPI, cards and net banking; payment messages from broadcast, live chat or a flow; pending vs paid tracking; retarget non-payers; payments dashboard. Only in India, Brazil and Singapore. | ✅ As Stripe payment links (Meta's payments are not offered in the UAE): from campaigns, live chat, flows, the API and store orders, with paid and pending tracking, reminders, retargeting of non-payers and a payments page (008) | 008 Commerce and payments |
| 8.4 | **WhatsApp Forms** (Meta WhatsApp Flows): multi-step in-chat forms with buttons, quick replies and text inputs; responses to attributes, CRM or webhook | ✅ Forms of up to 10 screens published to Meta, sent from live chat, flows and templates; answers to attributes, tags, consent and webhooks (008) | 008 Commerce and payments |
| 8.5 | **Webviews**: web pages and landing pages opened inside WhatsApp | ❌ | Commerce |

## 9. AI

| # | Capability | Our status | Planned in |
|---|---|---|---|
| 9.1 | **AI Agent Studio**, 7 steps: business info and instructions → tone/personality/guardrails → skills → knowledge (website crawl, PDF/DOCX uploads) → test (3 numbers) → publish | ✅ Our own agent editor: instructions, tone and guardrails, skills, knowledge (written answers, website pages, PDF and Word files), a preview chat and up to 3 test numbers, publish with numbered versions (004) | 004 AI agent |
| 9.2 | Agent skills: tool calling to any REST API with dynamic variables; replies with buttons, media or lists; long-term memory; escalation rules to a human | ✅ Safe API skills with variables and stored secrets (the customer confirms calls that change data), buttons, lists and media replies, remembering answers in contact attributes, starting flows, hand-over rules (004) | 004 AI agent |
| 9.3 | Agent library: prebuilt agents (sales, support, booking, lead qualification, returns, KYC, admissions…) | 🟡 Four starter agents written by us: sales enquiries, customer support, booking requests and lead qualification (004); returns, KYC and admissions not yet | 004 AI agent |
| 9.4 | AI message metering (1 reply = 1 AI message), with a usage dashboard | ✅ Every AI reply counts against a monthly limit with alerts at 80% and 100%; the AI usage page shows replies, test replies, cost and outcomes (004) | 004 AI agent |
| 9.5 | **AI Assistant**: dashboard copilot for contacts, templates, broadcasts, ads, flows and reports, with a confirmation preview before sending, spending or deleting | 🟡 The team assistant drafts templates, flows and campaigns, answers campaign report questions, and prepares sends and contact or tag deletions on a preview the member confirms (004); ads not yet | 004 AI agent (ads in Ads) |
| 9.6 | AI template generator, AI flow generator, AI campaign agent | ✅ The team assistant drafts templates (not submitted), flows (not published) and campaigns (not scheduled) from a prompt (004) | 004 AI agent |
| 9.7 | AI ads agent, AI ad creative generator, AI video ad generator | 🟡 *Write with AI* drafts the ad's main text and headline within Meta's limits, counted against the AI limit (007); images, videos and an ads agent not yet | 007 Ads manager |

## 10. Ads manager

| # | Capability | Our status | Planned in |
|---|---|---|---|
| 10.1 | Click-to-WhatsApp, website, lead-form and WhatsApp Status ads | ✅ Chat, lead form and website ads from the company's own ad account, with WhatsApp Status placements for chat ads (007) | 007 Ads manager |
| 10.2 | Objective, audience (location, age, gender, interests, lookalikes, customer lists, website visitors), placements, daily budget and duration, creative (upload or AI) | 🟡 Goal, places, ages, gender, interests, saved audiences from contacts with daily updates, lookalikes, special categories, placements, budget with Meta's minimum, dates, up to five versions from the media library and AI texts (007); website visitor audiences (a pixel) not yet | 007 Ads manager |
| 10.3 | Meta approval tracking (about 15–20 min); reporting (impressions, reach, clicks, CTR, CPC, spend) | ✅ Review read right after a submit and every 5 minutes with Meta's reasons; hourly results per day and version with chats, leads, visits, cost per chat and lead, CSV export, and a monthly spending cap (007) | 007 Ads manager |
| 10.4 | Free 72-hour messaging window for chats started from CTWA ads; ad-to-flow triggers | ✅ Live chat shows the ad and the free window; the campaign's flow and tag apply to chats from its ads; the flow builder's Ads card (007) | 007 Ads manager |
| 10.5 | Ad credits sold by AiSensy | ➖ We would pay Meta directly from the company's ad account | – |

## 11. Developer platform and integrations

| # | Capability | Our status | Planned in |
|---|---|---|---|
| 11.1 | Template message API (send) | ✅ Public API v1 with keys, idempotency and rate limits | – |
| 11.2 | Project APIs: contacts, tags, attributes and more | ✅ Contacts API v1: find by phone, create, update, tags, attributes, opt-in and opt-out, tags and attribute lists, drip enrolment; key permissions per area (006) | 006 Integrations |
| 11.3 | **Outbound webhooks**: message and status events pushed to your backend, with events chosen by toggles | ✅ Signed webhooks (Standard Webhooks) with chosen events, retries, a delivery log, resend, secret renewal and automatic pause with alerts (006) | 006 Integrations |
| 11.4 | Shopify: abandoned cart (up to 3 reminders), order confirmed/fulfilled/delivered/cancelled, COD confirmation and status, payment reminders, feedback, reorder; per-flow metrics | ✅ Order confirmed, shipped, delivered and cancelled notifications; COD confirmation with buttons, tags and automatic cancel; up to 3 cart reminders with recovery tracking; results per automation (006). Feedback and reorder messages are drips that start on an order placed or delivered (005, 006). | 006 Integrations |
| 11.5 | WooCommerce, OpenCart | ✅ WooCommerce with the same automations; unpaid orders get the cart reminders with their payment link (006). OpenCart not planned. | 006 Integrations |
| 11.6 | Zapier, Pabbly, Integrately, viaSocket ("2000+ apps") | ✅ Through their webhook and HTTP steps: signed events out, the API in (006); no app listed in their directories | 006 Integrations |
| 11.7 | CRMs and engagement tools: WebEngage, CleverTap, MoEngage, LeadSquared, Kylas, Superleap and others | 🟡 Generic webhooks and the API connect any of them (006); named connectors only on request | 006 Integrations |
| 11.8 | Razorpay and PayU payment notifications | ✅ As Stripe's signed notifications with a 15-minute reconciler, and `payment.*` events for outbound webhooks (008) | 008 Commerce and payments |

## 12. Growth tools and apps

| # | Capability | Our status | Planned in |
|---|---|---|---|
| 12.1 | **Website chat button / widget**: number, colour, CTA text, position, margins, corner radius, pre-filled message, widget brand name, image and greeting, per-URL settings; "Generate Snippet" | ✅ A website chat button with a designer and preview, page rules and a snippet; opens and chats counted through chat links (009) | 009 Templates and growth |
| 12.2 | WhatsApp link and QR generator | ✅ A WhatsApp link and QR generator, with saving as a tracked chat link for our numbers (009) | 009 Templates and growth |
| 12.3 | Website popup builder, pricing calculator, free AI tools (lead magnets) | ➖ Their marketing tools; a link/QR/widget generator covers our use | – |
| 12.4 | Android and iOS apps: live chat with push, broadcasts, drip, ads, contact sync, templates, AI agents | ✅ The platform installs on Android and iPhone home screens: live chat on phones, alerts with six kinds and hidden text (iPhone from the home screen), offline reading and drafts, quick views of campaigns, drips, ads and AI agents with pause and resume, broadcasts from a template, contacts with call, chat and phone contact import with consent (011). Store apps are not planned. | 011 |

## 13. Commercial items that do not apply to us ➖

- Subscription plans, trials, seats pricing and the plan limits matrix
- Wallet and prepaid message credits: Meta bills the company directly, and our rate card estimates cost
- Reseller, white-label and partner commission programs
- Multi-tenant projects for many customer companies
- Embedded Signup and coexistence, which need Meta partner status

---

## Roadmap to full functional parity

Feature numbers follow the order specs are started. 002 to 011 are built; each remaining row gets the
next free number when its spec starts. Agreed order: the AI agent, campaign growth (click tracking
and drips), integrations, click-to-WhatsApp ads, payments and templates growth are built; the other
rows are scheduled around them.

| Feature | Scope | Depends on |
|---|---|---|
| **002 Live chat inbox** ✅ built | Items 6.1–6.11, 6.13 and 6.14. Also agent rules 2.4, notifications 2.5, block 3.11, and "replied" metrics 5.6. | 001 |
| **003 Chatbot flow builder** ✅ built | Items 7.1–7.3 and 7.5–7.7: canvas, starters, keyword, pattern, template-button and first-message triggers, questions, lists, logic, API calls, hand-over, test numbers, versions and analytics | 002 |
| **004 AI agent and AI suite** ✅ built | Items 9.1–9.6: agents answering from knowledge, skills, hand-over, starter agents, usage and limits, the team assistant drafting templates, flows and campaigns. Still open: more starter agents (9.3) and ads in the assistant (9.5) | 002, 003 |
| **005 Campaign growth** ✅ built | Items 5.5, 5.7, 5.8 and 5.12, and clicked in 5.6: tracked links and clicks, retargeting by clicked, replied and held back, retry rounds, drips with starting events, leaving rules and results | 001, 002 |
| **006 Integrations and developer platform** ✅ built | Items 1.1 (guided connect), 5.9, 5.10 (chat links and QR codes, also the QR trigger of 7.2) and 11.2–11.7: signed webhooks, key permissions and the contacts API, API campaigns, Shopify and WooCommerce notifications, COD confirmation and cart reminders. Still open: Dialogflow (7.8, optional) and named CRM connectors (11.7) | 002, 003 |
| **007 Ads manager** ✅ built | Items 10.1–10.4 and the texts of 9.7: connection with checks, chat, lead form and website ads with Meta's review, chats from ads with the free window, flows and tags, results and a spending cap, audiences and lookalikes, lead forms. Still open: AI images and videos (9.7) and website visitor audiences (10.2) | 003, 006 |
| **008 Commerce and payments** ✅ built | Items 3.13, 4.8, 6.12, 7.4, 8.1–8.4 (8.3 as Stripe payment links) and 11.8: payment requests from chat, flows, campaigns, the API and store orders with statuses, reminders, reports and retargeting; the Meta catalog with product messages and carts into chat orders; WhatsApp Forms; commerce flow steps. Still open: webviews (8.5, optional) | 003, 006 |
| **009 Templates and growth** ✅ built | Items 4.1, 4.3–4.7, 4.9 and 4.11; 5.3, 5.6 (replied), 5.13 and 5.14; 12.1 and 12.2: one-time codes with authentication templates and a code API, carousel and limited-time offer templates, time-to-live, media from web addresses, replied counts and every row, overview, team and opt-in reports, samples, help, the website chat button and the link generator | 001, 006 |
| **010 Contacts, settings and security** ✅ built | Items 1.3, 1.4, 1.6 and 2.3; 3.2, 3.3, 3.5, 3.8, 3.9 and 3.10 (3.7 first-message tags came with 003); 5.11: segments with behaviour rules, bulk and automatic tags, lead sources, the contacts export, global attributes, keyword replies, birthday and date automations, two-factor sign-in, the business profile with name status and the blue tick checklist, and number guides. | 001 |
| **011 Mobile app (installable, with alerts)** ✅ built | Item 12.4: the installable app with live chat on phones, six alert kinds and hidden text, offline reading and drafts with safe sends, quick views with pause and resume, broadcasts from a template, and contacts with phone contact import. Still open: store apps (optional) | 002, 005, 007, 010 |

**What depends on Meta, not on us:**
- business verification and tier upgrades
- display-name and Blue Tick approval
- template approvals
- Ads Manager access (an ad account with billing)
- WhatsApp Payments, which are only offered in India, Brazil and Singapore. Our numbers are in the UAE, so payments use Stripe payment links (008).
- Catalog through Commerce Manager

## Sources (read 2026-11-19)

- **Pricing:** aisensy.com/pricing/usd
- **Live chat:**
  - live-chat-settings-feature
  - how-to-assign-agent-rules
  - understanding-chat-profile
  - how-to-use-live-chat-aisensy-with-chatbot
  - chats-in-history-page
  - how-to-initiate-new-conversations-directly-from-history-page
  - how-to-create-canned-messages-in-aisensy-app
  - how-to-setup-auto-replies-in-aisensy-app
  - notification-preferences
  - how-to-block-users-from-sending-you-spam-messages
- **Campaigns:**
  - features/whatsapp-broadcasting, click-tracking, whatsapp-retargeting, whatsapp-automation
  - tutorials: how-to-create-a-whatsapp-qr-code-campaign, how-to-automate-a-personalized-birthday-wish, how-to-retry-failed-messages-up-to-3-times, how-to-setup-whatsapp-api-campaigns, api-reference-docs
- **Commerce:** features/whatsapp-payments, whatsapp-catalog, whatsapp-forms, whatsapp-webviews
- **AI and ads:**
  - features/aisensy-meta-ads-manager, whatsapp-ai-agents, whatsapp-ai-assistant, whatsapp-chatbot
- **Contacts, profile and templates:**
  - how-to-create-whatsapp-button
  - how-to-create-first-message-tag-for-whatsapp-contacts
  - how-to-edit-whatsapp-business-profile-in-aisensy
  - how-to-automatically-optin-optout-users-in-aisensy-app
  - how-to-create-a-carousel-whatsapp-template-message-in-aisensy
- **Integrations:** integrations/shopify; whatsapp-co-existence-everything-you-need-to-know
- **Earlier report:** aisensy-reverse-engineering.md (2026-11-16)
- **Search:** one web search for the webhook reference (AiSensy's webhook event names are not published; ours will be our own)
