# Originality notes: Lagoon & Ink (feature 012, T055, SC-010)

**Purpose**: where each part of the new look comes from. AiSensy was the user's example of quality,
not a model to copy (spec, constitution Principle II). It was checked only against the public notes
in `docs/research/aisensy/`. Those notes describe features, limits and flows; they hold no
screenshots, colours, fonts or artwork. No competitor screen, text or asset was opened, saved or
traced for this work.

## Elements and their origin

| Element | What it is | Where it comes from | Check |
|---|---|---|---|
| Palette | Ink navy for the frame; lagoon teal for actions; coral for unread counts and highlights; iris for AI | Chosen for this platform in research R1. The values are OKLCH tokens in `globals.css`, tuned for contrast and verified by `tests/design-contrast.test.ts` | [x] |
| Status colours | Success, warning, danger, info and progress, as soft pills with a dot | The project's own status map (`lib/design/status.ts`). The dot means colour is never the only sign (WCAG 1.4.1) | [x] |
| Fonts | Inter (text) and Plus Jakarta Sans (titles) | Open-source fonts under the SIL Open Font License, stored in `app/fonts/` with their licences | [x] |
| Logo mark | A speech bubble with a wave, in a lagoon-to-iris gradient | Drawn as SVG for this platform (`components/brand/logo.tsx`). It shows the company's own `APP_NAME` | [x] |
| App icon | The bubble and wave on ink | Generated from the same mark (`app/app-icon/[size]/route.tsx`) | [x] |
| Illustrations | Empty, nothing found, error, no access, offline, not found, sign-in | Drawn as SVG in-house from basic shapes (`components/illustrations/`). Their colours come from tokens | [x] |
| Screen pictures | Chats, campaigns, contacts, templates, flows, AI agents, payments, ads, reports, and the key moments "number connected" and "campaign sent" (US4) | Drawn as SVG in-house from rectangles, circles and simple paths, in the same style as the set above; `tests/illustrations.test.tsx` checks titles and token colours | [x] |
| Public pages | Link pages, the QR poster and the website button | Our palette and logo mark inline (link pages load nothing); the button's default colour is our lagoon, and a company's own colour still applies | [x] |
| Sign-in | A brand panel (ink with soft glows, the picture and three plain lines) beside the form | Our own layout (pattern A of data-model §3) and our own wording | [x] |
| Layout patterns | List, detail, form, wizard, panes, canvas, home, guide, print | Common interface patterns, built from our primitives (PageHeader, DataTable, Panes, StickyActions) | [x] |
| Live chat | Three panes, a composer toolbar that turns to icons | Our own arrangement for the 002 live chat, made responsive | [x] |
| Message previews | A chat card on a warm wallpaper with white bubbles | Shows how a message looks on the customer's WhatsApp. The colours are the purpose-named tokens `--wa-*`, not a copied asset | [x] |
| Ad preview | A neutral feed card | Our own design. It says that Meta shows the real placements after review | [x] |
| Motion | Short fades, rises, staggered entrances, count-ups, view transitions | Our own timings (at most 400 ms per page, 600 ms per number). All of it is off with reduced motion | [x] |
| Copy | Short, plain sentences | Written for this platform's users and checked by the reply-style rules of the project | [x] |

## Checks

- [x] No colour value outside the tokens (`tests/design-tokens-only.test.ts`). Data values, such as
  a customer's widget colour, are marked `tokens-ok`.
- [x] Fonts are open source, with their licences shipped next to them.
- [x] Every picture in the app is drawn in the repository; none is downloaded or traced.
- [x] The competitor was checked against the public notes only.
