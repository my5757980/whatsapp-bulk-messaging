# Feature Specification: Premium Look and Feel ("Relay")

**Feature Branch**: `013-premium-experience`
**Created**: 2026-12-01
**Status**: Approved for implementation (the owner asked for the whole transformation in one go)
**Input**: "Complete premium UI/UX transformation, visual design, animation and interaction engineering of
the existing project: a distinctive identity, beautiful typography, a sophisticated colour system,
project-related imagery, meaningful GSAP/Motion animation, rich micro-interactions, a consistent design
language, excellent desktop, tablet and phone experiences, documented in DESIGN.md, verified on the
rendered pages. Preserve every feature, route, API, sign-in and business rule."

## Context

Feature 012 made every screen responsive and gave the platform its first identity (Lagoon & Ink). The
owner finds the result professional but generic: identical stat cards everywhere, all-caps menu labels,
a busy top bar, long phone scrolling on the home page, a flat sign-in page and few memorable moments.
This feature gives the platform a design language of its own, grounded in what the product is about —
business conversations on WhatsApp: messages, delivery ticks, read receipts, the reply window, a team
answering customers — without copying any competitor (constitution II) or WhatsApp's own brand.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A design language of our own (Priority: P1)

Every screen uses one committed system: a palette drawn from the product's world (lagoon, mist,
marigold for anything waiting on a person, read-receipt blue), two typefaces chosen for the job
(a hyperlegible face for phone numbers, codes and names, a characterful display face for headings and
key numbers), a radius and depth scale by hierarchy, and consistent controls (buttons, inputs, selects,
badges, tabs, tables, dialogs, sheets, menus, toasts, tooltips, skeletons).

**Independent Test**: open any screen; text and colours trace to the tokens in DESIGN.md; every
text/background pair meets WCAG AA; controls look and behave the same on every screen.

**Acceptance Scenarios**:
1. **Given** any page, **When** it renders, **Then** headings use the display face, body and data use the
   hyperlegible face, and numbers in tables and metrics use tabular figures.
2. **Given** the token pairs in DESIGN.md, **When** the contrast test runs, **Then** every pair passes AA.
3. **Given** a button, input or menu, **When** a member hovers, presses, focuses or waits, **Then** it shows
   a distinct hover, pressed, focus-visible, disabled and busy state.

### User Story 2 - A calm, clear frame (Priority: P1)

The menu and the top bar get out of the way: sentence-case group names instead of all-caps labels, a
clear active marker, a quiet dark scroll area, and a top bar with search, the assistant, alerts and one
account menu (name, role, two-factor, alert settings, sign out) instead of five loose links.

**Independent Test**: on any page at 390, 768, 1280 and 1920 px the menu and the top bar fit, the active
section is obvious, and every account action is reachable from the account menu by mouse, touch and
keyboard.

**Acceptance Scenarios**:
1. **Given** a signed-in member on a computer, **When** they open the account menu, **Then** it lists their
   name and role, Two-factor, Alerts and Sign out, and Escape closes it and returns focus.
2. **Given** a phone, **When** the member opens the drawer, **Then** the same actions are there.

### User Story 3 - A home page with a pulse (Priority: P1)

The home page opens with the most characteristic thing in this world: the journey of the period's
messages — sent, delivered, read, replied — as one wide band with large numbers, tick marks and the
failed count, drawn once in a short orchestrated sequence. Beside it, what needs a person now (chats
waiting, campaigns running). The other numbers sit in one compact ledger (two columns on phones) instead
of eight identical cards.

**Independent Test**: the numbers on the band and in the ledger equal the overview API for the period;
switching the period updates them; on a 390 px phone the page is clearly shorter than before (SC-004).

**Acceptance Scenarios**:
1. **Given** messages in the period, **When** the home page loads, **Then** the band shows sent, delivered,
   read and replied with their share of sent, and the drawing sequence ends within 1.2 s.
2. **Given** reduced motion, **When** the home page loads, **Then** the band appears complete at once.
3. **Given** a member without reports, **When** the home page loads, **Then** the band is replaced by their
   chats and the ledger shows only what their role allows.

### User Story 4 - Imagery and moments that feel crafted (Priority: P2)

Original, project-related imagery in one art direction (layered cut paper in the palette) appears where
it means something: the sign-in page and the "your campaign is on its way" moment. Images are optimised,
sized for each screen and never move the layout.

**Independent Test**: sign-in and the campaign moment show the images at every width without layout
shift; the images are original (generated for this project) and listed in DESIGN.md.

### User Story 5 - Motion with a purpose (Priority: P2)

One orchestrated moment per surface at most (home band, sign-in entrance, campaign launched), and motion
that answers a person's action everywhere else: pressing, opening and closing dialogs, sheets and menus,
a chat moving to the top of the list when a customer writes. All of it respects reduced motion, runs on
transforms and opacity, and never delays input.

**Independent Test**: with reduced motion nothing moves (motion-us3); page changes stay under 400 ms;
layout shift stays under 0.1; dialogs and menus animate open and closed.

### User Story 6 - Every list, form and detail page in the new language (Priority: P2)

Tables, filters, forms, detail headers, live chat bubbles and the composer adopt the system: clearer
hierarchy, tabular numbers, refined status badges, quieter section labels (no all-caps), and the reply
tools of live chat grouped so the composer stays calm.

**Independent Test**: the screen check (88 screens, 11 widths) still passes with no overflow, touch-size,
axe or pattern problem.

### Edge Cases

- Fonts fail to load: system fallbacks keep the same metrics (no layout shift).
- GSAP fails to load or is slow: the final state is already on screen; nothing is hidden waiting for it.
- Arabic and other non-Latin names fall back to system fonts and keep their direction.
- Print: no motion, no images behind text, the frame hidden (as in 012).

## Requirements *(mandatory)*

- **FR-001**: One token set (colour, type, radius, depth, motion) in `globals.css`, documented in DESIGN.md.
- **FR-002**: Fonts self-hosted (no network at build or run): Atkinson Hyperlegible Next (body, UI, data),
  Bricolage Grotesque (display), Atkinson Hyperlegible Mono (codes and variables only).
- **FR-003**: Every text/background token pair meets WCAG AA (tests/design-contrast.test.ts).
- **FR-004**: No all-caps group labels in the frame; section labels in sentence case.
- **FR-005**: An account menu in the top bar holds Two-factor, Alerts and Sign out; the phone drawer keeps them.
- **FR-006**: The home page shows the message journey band (sent, delivered, read, replied, failed) for
  members with reports, a "needs you" list, and the remaining numbers in one ledger.
- **FR-007**: GSAP is the only JavaScript animation library; it loads lazily (never in a route's first-load
  JavaScript) and every GSAP animation runs only under `prefers-reduced-motion: no-preference`.
- **FR-008**: Generated imagery is original, optimised (WebP, under 60 KB each), statically imported with
  intrinsic sizes and a blur placeholder, and carries no text, logos or people.
- **FR-009**: Dialogs, sheets, dropdown menus and toasts animate both opening and closing.
- **FR-010**: Live chat moves an updated conversation to the top of the list with a short slide (FLIP).
- **FR-011**: All existing routes, permissions, API calls and business rules are unchanged; e2e specs change
  only where a control moved (the account menu) or a home page expectation changed.

## Success Criteria *(mandatory)*

- **SC-001**: The screen check passes on all 88 screens at 11 widths (no overflow, 44 px touch targets
  below 1024 px, no serious or critical axe issue).
- **SC-002**: Every route's first-load JavaScript stays within +25 KB of `main`; LCP ≤ 2.5 s, INP ≤ 200 ms,
  CLS < 0.1 on the throttled phone (web-perf).
- **SC-003**: With reduced motion, no transform animation runs on sign-in, home, a campaign, live chat, a
  flow or the phone app.
- **SC-004**: The home page at 390 px is at least 25% shorter than the 012 home page with the same data
  (measured on the demo data: 2718 px before, 2241 px with the setup guide open in the first pass).
- **SC-005**: All 012 e2e journeys pass with only the account-menu and home-layout changes.

## Assumptions

- The owner approved the direction by asking for autonomous execution; DESIGN.md records every choice.
- Two images could be generated before the image service's balance ran out; other places keep the 012
  SVG illustrations, restyled to the palette.
- Dark mode is out of scope (it was not in 012 either).

## Out of Scope

- New features, API or schema changes; copy rewrites beyond labels touched by the redesign.
- A Motion (Framer Motion) dependency: GSAP and CSS cover every need (see plan, Complexity Tracking).
