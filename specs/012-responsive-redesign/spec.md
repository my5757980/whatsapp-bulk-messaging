# Feature Specification: Responsive, Professional Redesign of the Whole Platform

**Feature Branch**: `012-responsive-redesign`
**Created**: 2026-11-30
**Status**: Draft
**Input**: User description: "Professional responsive redesign of the whole platform (web dashboard, live chat, flow builder, settings, public pages and the phone app). Goals from the product owner: (1) every screen of every feature (001–011) must work 100% on every screen size, from the smallest phone (320 px wide) to large desktop monitors (2560 px and wider), with no horizontal scrolling, no cut-off or overlapping content, touch-friendly controls on phones and tablets, and layouts that adapt (tables become cards or scroll inside their own area, multi-pane screens like live chat collapse into one pane with navigation on small screens, wizards and forms stack); (2) the current look is plain and unpolished; the platform needs a professional, modern, decent visual identity of its own: an original color palette and typography, consistent spacing and components, polished navigation, motion (page and panel transitions, list and card entrance animations, scroll-reveal on longer pages, hover and press micro-interactions, skeleton loading), meaningful imagery (original illustrations for empty states, onboarding, sign-in and key moments), and data visual summaries where they help (for example an overview home page with key numbers and charts). The quality bar is the polish of leading WhatsApp marketing platforms such as AiSensy, but the design must be our own: interactive and creative, never copying their layouts, colors, text, images or assets (constitution Principle II). Any suitable library may be used (for example a motion library). Animations must respect the reduced-motion setting, keep accessibility (contrast, keyboard, screen readers) and must not slow the app down. Behaviour and APIs of existing features stay the same; this is a presentation-layer redesign covering every existing screen without leaving any section out."

## Context

The platform (features 001–011) works, but the office team and the product owner find it plain. A
demo on 2026-11-30 also showed a layout fault: the live chat page scrolls sideways at 1280 and
1600 px because its composer toolbar does not wrap.

The product owner asked for two things, for every screen:
- the whole platform must work on every screen size;
- it needs a professional look of its own, with decent colors, motion and imagery.

Leading WhatsApp marketing platforms set the quality bar, but nothing may be copied from them
(constitution Principle II).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Every screen works on every screen size (Priority: P1)

A team member opens any part of the platform on a 320 px phone, a tablet, a laptop or a 2560 px
monitor. They can read everything and reach every action without scrolling the page sideways or
pinching to zoom.

**How layouts adapt:**
- Navigation turns into a compact menu on small screens.
- Tables become cards or scroll inside their own box.
- Screens with several panes show one pane at a time on phones, with a clear way back:
  - live chat (list, chat, profile);
  - the flow builder (canvas and step settings);
  - the template designer (form and preview);
  - wizards.
- Forms stack into one column with the main buttons always in reach.
- Wide screens use the extra space well, without stretching lines of text.

**Why this priority**: It is the first thing the product owner asked for. A screen that breaks on a
phone or a laptop blocks real work, as the live chat page did in the demo.

**Independent Test**: Visit every screen in the inventory (below) at the agreed widths. Check that:
- the page never scrolls sideways;
- nothing is cut off or overlapping;
- every action can be reached and tapped.

**Acceptance Scenarios**:

1. **Given** any screen and a width between 320 and 2560 px, **When** it loads with realistic data,
   **Then** the page has no horizontal scroll, and no text, button or field is cut off or hidden
   behind another element.
2. **Given** a 360 px phone, **When** a member opens live chat, **Then** they see the chat list. They
   can open a chat, see its profile and go back, one pane at a time, with every composer action
   reachable.
3. **Given** a 1280 px laptop, **When** a member opens live chat with a chat and its profile open,
   **Then** all three panes fit and the composer's actions wrap instead of widening the page.
4. **Given** a list screen with many columns (campaigns, contacts, payments, audit log) on a phone,
   **When** it loads, **Then** each row shows as a card with its key fields and actions, or the table
   scrolls inside its own box with the first column kept in view.
5. **Given** a long form or wizard (new campaign, ad, flow step, template), **When** it is used on a
   phone, **Then** fields are in one column, the keyboard does not hide the field being typed in, and
   the main buttons stay reachable.
6. **Given** a tablet turned from portrait to landscape, **When** the screen rotates, **Then** the
   layout adapts without losing what the member typed or where they were.

---

### User Story 2 - A professional visual identity of our own (Priority: P1)

The whole platform gets one original, decent look:
- a color palette and typography made for it;
- consistent spacing, corners, shadows and icons;
- status colors with one meaning everywhere (delivered, read, failed, running, paused, waiting);
- polished navigation and page headers;
- a sign-in page that presents the product.

The phone app and the public pages (sign-in, invitation, offline page, link pages, the printable
QR poster) share it.

**Why this priority**: It is the product owner's second main ask. One shared identity also gives
the motion, imagery and home page stories a base to build on.

**Independent Test**: Review every screen in the inventory against the design guide. Each screen
uses only the guide's colors, type styles and components, and none still has the old look.

**Acceptance Scenarios**:

1. **Given** the design guide, **When** any two screens are compared, **Then** buttons, inputs,
   cards, tables, badges, tabs and dialogs look and behave the same.
2. **Given** a status shown on several screens (for example "Delivered" in a campaign, in live chat
   and in a report), **When** it appears, **Then** it uses the same color and label everywhere.
3. **Given** a reviewer with the competitor reference, **When** they compare layouts, colors, text,
   imagery and motion, **Then** nothing is copied.
4. **Given** the company's name setting, **When** the sign-in page and the app frame load, **Then**
   they show the company's name with the platform's own logo mark.

---

### User Story 3 - Motion and feedback that feel alive (Priority: P2)

Moving around the platform feels smooth and responsive:
- pages and panels move gently in and out;
- lists and cards appear with a short staggered entrance;
- longer pages reveal sections as they are scrolled into view;
- buttons, cards and rows react to hover and press;
- summary numbers count up;
- waiting areas show skeletons shaped like the coming content, not a plain "Loading…";
- a new chat message or status change is highlighted briefly without moving what the member is reading.

**Why this priority**: Motion makes the product feel professional, but it is only safe to add once
the layouts and the identity are in place.

**Independent Test**: Walk through the main flows (sign in, home, a campaign, live chat, a flow) and
watch each moment listed above. Then repeat with the device's reduced-motion setting on: nothing
should move, and states change at once.

**Acceptance Scenarios**:

1. **Given** a member moves between pages, **When** the new page appears, **Then** it fades or
   slides in, within 400 ms, and never blocks typing or clicking.
2. **Given** a data screen is loading, **When** data is not there yet, **Then** a skeleton in the
   shape of the content shows, and is replaced without the layout jumping.
3. **Given** the reduced-motion setting is on, **When** any screen is used, **Then** no movement
   animation plays and every state still shows correctly.
4. **Given** a member is reading a chat, **When** a new message arrives, **Then** it appears with a
   short highlight and the view does not jump away from the member's reading position.

---

### User Story 4 - Imagery, empty states and first steps (Priority: P2)

Screens that have nothing to show yet use an original illustration. They also say in one sentence
what the screen is for and give the next action. Examples: no campaigns yet, no chats, no flows,
no AI agents, no contacts, no payments, nothing found by a search.

Key moments also get a visual:
- sign-in;
- a number connected;
- a first campaign sent;
- errors: not found, no access, offline, something went wrong.

A new company sees a short first-steps guide that tracks what is already done:
- connect a number;
- get a template approved;
- add contacts;
- send a first campaign;
- invite the team;
- try live chat.

**Why this priority**: It makes the product friendly and self-explaining for an office team with
no technical background. It is not needed for the layouts or the identity to work.

**Independent Test**:
- Open every list screen with no data: each shows its illustration, purpose and next action.
- With a fresh company, the first-steps guide shows; each step ticks itself when done; the guide
  can be hidden.

**Acceptance Scenarios**:

1. **Given** a list screen with no records, **When** it opens, **Then** it shows an original
   illustration, one sentence on what the screen is for, and a button for the next action (when
   the member is allowed to take it).
2. **Given** a search or filter with no matches, **When** results are empty, **Then** a distinct
   "nothing found" state offers to clear the filters.
3. **Given** a new company, **When** an admin signs in, **Then** the first-steps guide lists the
   steps with their status. Each step opens the right screen.

---

### User Story 5 - Overview home page with key numbers and charts (Priority: P2)

After signing in on a computer or tablet, members land on a home page that summarises their
business at a glance:
- messages sent, delivered, read and replied to;
- open and waiting chats;
- running campaigns and drips;
- AI agent replies and hand-overs;
- payments collected;
- the messaging tier and number quality.

Members choose today, the last 7 days or the last 30 days, and see trend charts for the main
numbers. Each card links to the page with the details. Members see only the sections their role
allows.

**Why this priority**: Visual summaries make the platform feel complete and give managers a reason
to open it. They come after the base, because they use the new identity and motion.

**Independent Test**: Sign in as an admin, a manager and an agent with sample data. Check that:
- the home page numbers match the existing pages for the same period;
- the charts resize from a phone to a wide monitor;
- each role sees only its allowed sections.

**Acceptance Scenarios**:

1. **Given** an admin with data, **When** the home page opens, **Then** the cards show the same
   totals as the campaigns, live chat, drips, AI and payments pages for the chosen period.
2. **Given** an agent without campaign access, **When** the home page opens, **Then** only the
   sections the agent may see appear, with no empty gaps.
3. **Given** a phone, **When** the home page opens, **Then** cards stack in one column, charts fit
   the width, and their numbers can be read by touch.

---

### User Story 6 - The phone app and public pages share the new look (Priority: P3)

The installed phone app (feature 011) gets the new identity and motion: its tabs, chat screens,
bottom sheets, the alerts screen and the offline frame.

Public and printable pages match the identity too:
- sign-in and invitation;
- the link pages shown for unknown, expired or limited links;
- the QR poster;
- the website chat button's default style (companies can still choose its colors).

**Why this priority**: These screens already work, and their users are fewer or occasional.

**Independent Test**: Install the app on a phone and open each phone screen and each public page.
They follow the design guide and still behave as before.

**Acceptance Scenarios**:

1. **Given** the installed app, **When** its screens are used, **Then** they follow the design
   guide, and every 011 behaviour still works: offline reading, drafts, alerts, safe sends.
2. **Given** an expired link, **When** a customer opens it, **Then** the page they see matches the
   identity and still says why the link does not work.

---

### Edge Cases

- **Very long values:** a name, phone number, template text, URL or campaign name must wrap or
  truncate. The full value stays reachable by tooltip, tap or detail view.
- **Large numbers:** 1,000,000+ messages, many currencies, and dates in the company's time zone
  must fit their cards and table cells.
- **Browser zoom:** at 200% zoom on a laptop, screens follow the small-screen layouts rather than
  breaking.
- **Phone keyboard:** a keyboard that covers half the screen must not hide the field being typed in
  or the send button (live chat and forms).
- **Busy flow:** a flow with 100+ steps, or a segment with many rule groups, stays usable on a
  tablet. On a phone, editing the canvas is limited to what fits: the canvas can be viewed and
  steps can be opened in a sheet.
- **Slow connection:** skeletons show, and partial data must not shift the layout as it arrives.
- **Printing:** reports and the QR poster print cleanly without navigation or motion.
- **Customer content:** right-to-left text in names and chat messages shows correctly inside the
  English layout.
- **High contrast:** with the operating system's high-contrast or forced colors setting, controls
  stay visible and usable.
- **Old screens:** a screen missed by the redesign must be caught by the automated screen check
  before release, not by users.

## Requirements *(mandatory)*

### Functional Requirements

**Responsive layouts (US1)**

- **FR-001**: Every screen in the inventory MUST work at any width from 320 px to 2560 px and wider,
  without horizontal page scrolling, cut-off content or overlapping elements.
- **FR-002**: Layouts MUST adapt across these width ranges:
  - phones: under 640 px;
  - large phones and small tablets: 640–767 px;
  - tablets: 768–1023 px;
  - laptops: 1024–1439 px;
  - desktops: 1440–1919 px;
  - large monitors: 1920 px and wider.

  On large monitors, content MUST use the space with more columns or side panels instead of
  stretching. Lines of running text MUST stay at a readable length (about 80 characters at most).
- **FR-003**: The main navigation MUST adapt to the screen:
  - a full side menu on desktops;
  - a collapsible menu on tablets and laptops;
  - a menu drawer on phones.

  The current section MUST always be visible, and every section the member may open MUST be
  reachable in at most two taps.
- **FR-004**: Tables with more columns than fit MUST either become cards that show the key fields and
  actions, or scroll inside their own area with the first column kept in view. A table MUST never
  widen the page.
- **FR-005**: Screens with several panes MUST show one pane at a time on phones, with a clear back
  action, and more panes as width allows. This covers:
  - live chat: list, chat and profile;
  - the flow builder: canvas and step settings;
  - the template designer: form and preview;
  - the segment builder;
  - the ad and campaign wizards;
  - the form builder;
  - the catalog.
- **FR-006**: Forms and wizards MUST stack into one column on phones. Their main actions MUST stay
  reachable (for example a footer that stays in view). Fields MUST bring up the matching phone
  keyboard: email, phone number or number.
- **FR-007**: Dialogs MUST open as bottom sheets on phones (as since 011). Dialogs that hold large
  forms MUST open full screen on phones.
- **FR-008**: On touch screens, every interactive control MUST have a touch area of at least
  44 × 44 px. Every action reachable by hover on a computer MUST have a touch alternative.
- **FR-009**: Long values MUST wrap or truncate, and the full value MUST stay reachable. This
  covers names, phone numbers, IDs, URLs, template texts and amounts.
- **FR-010**: When a phone keyboard opens or a device rotates, the field being edited and the main
  action MUST stay visible, and nothing typed may be lost.
- **FR-011**: Charts, previews (template, form, ad, website button) and QR codes MUST resize to
  their area and stay readable on phones.
- **FR-012**: Printable views (the QR poster and reports) MUST print without navigation, motion or
  cut-off content.

**Visual identity (US2)**

- **FR-013**: The platform MUST have one original design guide, written down and shown on a guide
  screen that only admins can open, so future screens can follow it. It defines:
  - a color palette: primary, accent, neutrals, and success, warning, danger and info colors;
  - typography: font families and a size and weight scale;
  - spacing, corner, shadow and icon styles;
  - component styles;
  - motion rules.
- **FR-014**: Every screen in the inventory MUST use the design guide's colors, type styles and
  components. No screen may keep the previous plain look, and no screen may use colors or fonts
  outside the guide.
- **FR-015**: Each status MUST have one color and one label everywhere it appears. This covers
  message statuses, campaign, drip and ad states, chat states, payment states, template approval,
  number quality and consent.
- **FR-016**: The sign-in page, the app frame and the installed app MUST show the company's name
  (the existing app name setting) with the platform's own original logo mark.
- **FR-017**: The design MUST be original. Layouts, colors, wording, images, icons and animations
  may not be copied from competitors (constitution Principle II). Every illustration, logo mark and
  image MUST be made for this platform, or come from a source whose licence allows commercial use
  without attribution clauses that the product cannot meet.

**Motion and feedback (US3)**

- **FR-018**: The platform MUST provide:
  - transitions between pages and for panels and sheets;
  - short staggered entrances for lists and cards;
  - reveal-on-scroll for sections of longer pages (home, reports, guides);
  - hover and press feedback on buttons, cards and rows;
  - count-up for summary numbers.
- **FR-019**: Motion MUST last 150–400 ms for transitions and at most 600 ms for any single
  animation. It MUST never block typing, clicking or scrolling, and MUST never delay a screen's
  content from being usable.
- **FR-020**: When the device or browser asks for reduced motion, every movement animation MUST be
  turned off. States MUST change at once, and only essential, non-moving feedback (such as color
  changes) may remain.
- **FR-021**: Every screen that loads data MUST show a skeleton shaped like its content while
  waiting, and MUST replace it without the layout jumping.
- **FR-022**: Live updates (new chat messages, status changes, counts) MUST be highlighted briefly
  without moving the content the member is reading or typing in.

**Imagery, empty states and first steps (US4)**

- **FR-023**: Every list or data screen MUST have a designed empty state with an original
  illustration, a one-sentence purpose and the next action. The action is shown only to members
  allowed to take it.
- **FR-024**: Searches and filters with no matches MUST show a distinct "nothing found" state that
  offers to clear them.
- **FR-025**: The sign-in page and these key moments MUST have original imagery:
  - a number connected;
  - a first campaign sent;
  - errors: not found, no access, offline, something went wrong.
- **FR-026**: For admins of a company that has not finished setup, the platform MUST show a
  first-steps guide that works its status out from existing data:
  - connect a number;
  - get a template approved;
  - add contacts;
  - send a first campaign;
  - invite the team;
  - try live chat.

  Each step MUST open the right screen. The guide MUST be dismissible, and MUST disappear when all
  steps are done.

**Overview home page (US5)**

- **FR-027**: After signing in on a tablet or computer, members MUST land on a home page. It shows,
  for today, the last 7 days or the last 30 days:
  - messages sent, delivered, read and replied to;
  - open and waiting chats;
  - running campaigns and drips;
  - AI agent replies and hand-overs;
  - payments collected;
  - the messaging tier and number quality.

  The installed phone app keeps landing on its chats screen (011).
- **FR-028**: The home page MUST show trend charts for the main message numbers in the chosen
  period. Each card MUST link to the page with its details.
- **FR-029**: The home page numbers MUST match the existing pages for the same period and time
  zone. A member MUST see only the sections their role allows, and no empty gaps.

**Phone app and public pages (US6)**

- **FR-030**: The installed phone app's screens MUST follow the design guide, keeping every 011
  behaviour: offline reading, drafts, safe sends, alerts and quick views.
- **FR-031**: These pages MUST follow the design guide:
  - sign-in and invitation;
  - the offline page;
  - the link pages for unknown, expired or limited links;
  - the QR poster.

  The website chat button's default style MUST follow it too, while companies keep their own
  color choices.

**Quality, accessibility and safety of the change**

- **FR-032**: All screens MUST meet WCAG 2.2 level AA. This covers:
  - contrast;
  - visible focus;
  - full keyboard use;
  - labels for screen readers;
  - no content that flashes more than three times a second.
- **FR-033**: The redesign MUST NOT change any feature's behaviour, permissions, data or existing
  APIs. Wording may be polished, but its meaning must stay the same. New read-only data is allowed
  only for the home page and the first-steps guide.
- **FR-034**: Pages MUST stay at least as fast as before the redesign: no slower to show content,
  respond to input or settle their layout.
- **FR-035**: The platform MUST support the latest two versions of these browsers:
  - Chrome, Edge, Firefox and Safari on computers;
  - Safari on iPhone (iOS 16.4 or newer, as in 011);
  - Chrome and Samsung Internet on Android.

### Screens in scope (the inventory)

Every screen below is in scope, with its own small-screen behaviour.

1. **Sign-in and team:** sign-in, invitation, account alerts, two-factor setup, settings team,
   security, audit log, API keys.
2. **Campaigns:**
   - list, new campaign wizard, campaign detail and report;
   - retry rounds, API campaigns (list and detail);
   - chat links (list, detail, QR poster), the WhatsApp link generator.
3. **Contacts:** list, detail, import, segments (list and builder), global and contact attributes,
   automatic tags.
4. **Templates:** list, new template designer, template detail, samples.
5. **Live chat:** inbox (list, chat, profile), team view, saved replies, media library, live chat
   settings.
6. **Automation:** flows (list and builder), drips (list and detail), date automations (list and
   detail), keyword replies.
7. **AI:** AI agents (list and editor), AI usage, the team assistant.
8. **Growth and reports:** reports, API messages.
9. **Ads:** ads list, new ad, ad detail, connection, audiences, lead forms (list and detail).
10. **Commerce:** payments (list, detail, gateway, settings), catalog, forms (list, builder,
    answers).
11. **Integrations and channels:** stores (list and detail), webhooks (list and detail), website
    button (list and detail), one-time codes.
12. **Numbers:** WhatsApp numbers, the connection wizard, the business profile, the number guides,
    the rate card.
13. **Phone app (011):** chats, chat, contacts, contact, phone import, results, broadcast, more,
    alerts, the offline frame.
14. **Public and printable:** link pages (unknown, expired, limited), the QR poster, the website
    chat button's default style.
15. **New:** the overview home page, the first-steps guide, the admin design guide screen, and
    designed error pages (not found, no access, something went wrong).

### Key Entities *(include if feature involves data)*

- **Design guide**: the shared identity. It holds the palette, typography, spacing, corners,
  shadows, icons, component styles, motion rules and the illustration set. Every screen follows it.
- **Screen inventory**: the list above. For each screen it records the layout pattern at each
  width range, and whether the screen has passed the screen check.
- **Overview figures**: read-only totals and daily trends built from existing data (messages,
  chats, campaigns, drips, AI turns, payments, number tier and quality), per period and role.
- **First-steps status**: worked out from existing data (numbers, templates, contacts, campaigns,
  members, chats), plus whether an admin hid the guide.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the screens in the inventory pass the screen check, with no horizontal page
  scrolling and no cut-off or overlapping content. The check runs at these widths: 320, 360, 390,
  414, 768, 834, 1024, 1280, 1440, 1920 and 2560 px.
- **SC-002**: On phone and tablet widths, 100% of interactive controls on inventory screens have a
  touch area of at least 44 × 44 px.
- **SC-003**: Automated accessibility checks report zero serious or critical issues on every
  inventory screen. All text and controls meet AA contrast.
- **SC-004**: With reduced motion on, zero movement animations play across the main flows: sign
  in, home, campaign, live chat, flow, phone app.
- **SC-005**: Pages are at least as fast as before. On a mid-range phone over a typical mobile
  connection:
  - the main content shows within 2.5 seconds;
  - interactions respond within 200 ms;
  - layout shift stays under 0.1;
  - no animation drops frames noticeably.
- **SC-006**: 100% of list and data screens have a designed empty state and a skeleton loading
  state, and zero screens show a plain "Loading…" text.
- **SC-007**: In a review with at least five office team members using a phone and a computer:
  - at least 90% finish five common tasks without help (send a campaign, reply in live chat, find a
    contact, check a report, change a setting);
  - their average rating of "looks professional and easy" is at least 4 out of 5.
- **SC-008**: Every existing automated test of features 001–011 still passes, with behaviour
  unchanged. Only selectors may be updated where the markup changed.
- **SC-009**: The home page totals match the detail pages for the same period and role in 100% of
  checked cases.
- **SC-010**: A reviewer with the competitor reference finds zero copied layouts, colors, texts,
  images, icons or animations.

## Assumptions

- **Language and direction:** the platform stays in English, left to right. Customer content in
  other scripts (including right-to-left) shows correctly; a full Arabic layout is out of scope.
- **Themes:** one light theme is designed now. A dark theme is out of scope, but the design guide
  is built so one can be added later.
- **Branding:**
  - the company's name comes from the existing app name setting;
  - the platform gets an original logo mark;
  - the platform keeps its own palette; companies do not choose colors, except for the website
    chat button as today.
- **Landing page:** the home page becomes the computer and tablet landing page instead of
  Campaigns. The installed phone app keeps landing on Chats.
- **Flow builder on phones:** phones can view the canvas and edit steps in sheets. Building large
  flows is done on a tablet or computer, as in other professional tools.
- **Images:** illustrations and imagery are original, made for this platform or generated for it,
  or come from libraries whose licences allow commercial use.
- **Tests:** existing automated tests may have their selectors updated where markup changed, but
  not what they check.
- **Reference:** the competitor was studied only from public information. It sets the quality bar
  only; nothing is reused.

## Dependencies

- Features 001–011, their screens and their automated tests (93 end-to-end scenarios at the time of
  writing).
- The existing app name setting (010, 011) and the 011 phone app behaviours.
- The 011 quick view data (campaign, drip, ad and AI agent summaries) can feed parts of the home
  page. The daily trends and first-steps status need new read-only data only.

## Out of Scope

- New business features or changes to existing behaviour, permissions or APIs, apart from the
  read-only data for the home page and the first-steps guide.
- A dark theme, a full Arabic layout, and company-chosen color themes.
- Native store apps; the phone app stays the installable 011 app.
- Marketing websites or landing pages outside the platform.
