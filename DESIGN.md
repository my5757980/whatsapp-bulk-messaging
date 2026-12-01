# Relay — the design system

The look and feel of the platform since feature 013 (`specs/013-premium-experience/`). Every screen is
built from the tokens in `apps/web/src/app/globals.css`; this file says what they mean and when to use
them. The in-app guide at **Settings → Design** shows the live components.

## 1. Point of view

The product is about business conversations on WhatsApp: a team answering customers and sending
campaigns to people who opted in. Relay borrows its material from that world — the speech bubble, the
delivery and read ticks, the reply window, the queue of people waiting — and uses it for function, not
decoration. It is calm by default and vivid only where something needs a person.

Quality bars (not templates): the restraint of Linear, the typographic care of Stripe, the speed of
Raycast. Nothing is copied from them or from any competitor (constitution II).

**Spend boldness in one place per screen.** The home page's message journey band and the sign-in art
are the memorable moments; everything around them stays quiet and disciplined.

## 2. Colour

Tokens only: components never pick their own colours (`tests/design-tokens-only.test.ts`), and every
text/background pair passes WCAG AA (`tests/design-contrast.test.ts`). The hex mirror for the manifest
and icons is `src/lib/design/palette.ts`.

| Name | Hex | Token | Role |
|---|---|---|---|
| Harbor ink | `#0F2229` | `--ink` | The frame: main menu, the scrim behind dialogs |
| Lagoon | `#0E6B66` | `--primary` | Actions, the active place, links, our own bubbles |
| Mist | `#E2EEE9` | `--mist` | Tinted surfaces: the home band, sign-in, empty states |
| Marigold | `#F0B24A` | `--marigold` | Waiting on a person: unread chats, waiting customers, pending approvals |
| Read blue | `#2C6CB8` | `--read` | "Read" in charts and statuses, information |
| Iris | `#5E4BC9` | `--ai` | Anything the AI agent or assistant does |

Supporting: background `#F4F7F6`, card `#FFFFFF`, text `#13252B`, muted text `#53646A`, hairline
`#DCE5E2`, success `#1E7A4C`, danger `#B9382C`, coral `#E7795D` (accents in pictures only).

Rules:
- Marigold means *someone is waiting*. Never use it for decoration or for "new" alone.
- Read blue appears where something was read or is informational; "sent" is lagoon, "replied" marigold.
- Colour is never the only signal: statuses carry a dot and a word, charts a legend and a table.
- Chart series (in order): lagoon `--chart-1`, read blue `--chart-2`, marigold `--chart-3`, iris
  `--chart-4`, slate `--chart-5`.

## 3. Type

| Face | Token | Use |
|---|---|---|
| Atkinson Hyperlegible Next | `--font-sans` | Everything people read and type: body, controls, tables, phone numbers, names |
| Bricolage Grotesque | `--font-display` | Page titles, section titles, key numbers, the sign-in line |
| Atkinson Hyperlegible Mono | `--font-mono` | Template variables `{{1}}`, codes, API keys — never as decoration |

Why: people in this product read phone numbers, order IDs, one-time codes and names in many languages
all day. Atkinson keeps 0/O, 1/l/I and rn/m apart. Bricolage gives headings and big numbers a voice of
their own at display sizes.

Scale (fluid, `globals.css` `@theme`): display 32→52 px / 1.04, h1 24→32 px / 1.15, h2 21 px, h3 17 px,
body 14–16 px, small 12–13 px. Headings use tight tracking (−0.02em) and balanced wrapping. Numbers in
tables and metrics use tabular figures (`table`, `[data-numeric]`).

Rules: sentence case everywhere — no all-caps labels, no tracked-out eyebrows; one weight step between
levels (600 titles, 500 labels, 400 body); line length under 80 characters for prose.

## 4. Shape and depth

Radius grows with the size of the thing: chips and pills full, controls `md` (10 px), list items and
inner tiles `lg` (12 px), panels `xl` (16 px), sheets and the sign-in art `2xl` (22 px).

Depth is earned: panels sit on a hairline with a breath of shadow (`shadow-soft`); only things that float
— menus, popovers, dialogs, toasts — cast a real shadow (`shadow-overlay`). Interactive tiles lift by
1 px on hover (`shadow-raised`); pressed controls sink (`shadow-press`).

## 5. Layout

- **Frame**: the harbor-ink menu (full from 1024 px, icon rail at 768–1023 px, a drawer below), the top
  bar with search, the assistant, alerts and one account menu.
- **Pages**: the 012 patterns (list, detail, form, panes, home) stay. Content is left aligned; titles,
  descriptions and actions share one header.
- **Metrics**: one ledger panel with hairline dividers, not a grid of identical cards; two columns on
  phones, up to four on wide screens. Each entry is a link to its page.
- **Home**: the message journey band (sent → delivered → read → replied, plus failed) on mist, what needs
  a person beside it, then the ledger, the trend and the numbers' health.

## 6. Motion

Principles: every animation has a job; one orchestrated moment per surface at most; transforms and
opacity only; never delay input; nothing moves with reduced motion (`motion-us3`).

| Token | Value | Use |
|---|---|---|
| `--dur-fast` | 140 ms | Hover, press, menus opening |
| `--dur-base` | 220 ms | Dialogs, state changes |
| `--dur-page` | 260 ms | Page changes (`<ViewTransition>`, 012) |
| `--dur-emphasis` | 420 ms | Sheets, the art entering |
| `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | Things arriving |
| `--ease-in-quick` | `cubic-bezier(0.4, 0, 1, 1)` | Things leaving (faster than arriving) |

Engines: CSS for every response to an action (press, hover, focus, menus, dialogs and sheets opening
and closing); React `<ViewTransition>` for page changes; **GSAP** (lazy, `src/lib/motion/gsap.ts`) for
the orchestrated moments only:

1. Home band — the journey line draws, the four numbers count up, the ticks land (≤ 1.2 s, once).
2. Sign-in — the art settles in and the headline lines rise.
3. Campaign launched — the art lifts off with the "on its way" message.
4. Live chat list — a chat that moves to the top slides there (FLIP).

GSAP never ships in first-load JavaScript and only animates *from* an offset to the rendered state.
No Motion (Framer Motion) dependency: GSAP and CSS cover every case with one engine.

## 7. Imagery

Art direction: **layered cut paper** — speech bubbles, ticks and a paper plane in lagoon, mist, off-white
and marigold, with one touch of read blue, photographed in soft studio light. No text, logos, people or
phone screens. Original, generated for this project; WebP, statically imported (intrinsic size and blur
placeholder from `next/image`), never moving the layout.

| File | Where | Made with |
|---|---|---|
| `src/assets/art/signin-conversation.webp` (1200×1490, 27 KB) | Sign-in panel | tastepix, Nano Banana 2.1, 2026-12-01 |
| `src/assets/art/campaign-sent.webp` (800×800, 11 KB) | "Your campaign is on its way" | tastepix, GPT Image 2.5 Fast, 2026-12-01 (style reference: the sign-in art) |

Empty states keep the 012 SVG illustrations (small, crisp, tokenised colours). New art follows the same
direction and prompt style.

## 8. Voice

Plain, active, specific: buttons say what happens ("Send campaign", "Take chat"); the same action keeps
the same word through a flow; errors say what happened and how to fix it, without apologising; empty
screens invite the next step. No middle-dot meta strings where a label would be clearer.

## 9. Anti-patterns (do not)

- Identical rounded cards with the same shadow for everything; gradient washes as decoration.
- All-caps eyebrows, tracked-out labels, monospace for decoration, "→" appended to buttons.
- Cream background with a terracotta accent; near-black with an acid accent.
- Fade-and-rise on every section; hover lifts on things that are not clickable.
- WhatsApp's own logo, colours or marks.

## 10. QA notes (render → inspect → fix)

Rendered with Playwright on the demo API and checked by the CI screen check (88 screens × 11 widths):

- Sign-in at 1440 and 390 px: the line and the card share one left edge; a duplicated sentence went;
  the form never waits for the entrance animation.
- Home at 390, 768, 1440 and 1920 px: long amounts wrap in the ledger; the setup guide folds done steps
  into chips; the band is two by two on phones and tablets; six ledger columns on wide screens.
- Live chat at 1440 px: the reply tools are one quiet row, read ticks are blue, unread counts marigold.
- CI found and we fixed: the account button's name (label in name), names that clashed in the specs,
  long template names at 320 px, the page-change sample size.

## 11. Accessibility floor

44 px touch targets below 1024 px; visible focus (2 px lagoon ring, 2 px offset); AA contrast; reduced
motion respected; the screen check (`e2e/screens.spec.ts`) holds all 88 screens to this at 11 widths.
