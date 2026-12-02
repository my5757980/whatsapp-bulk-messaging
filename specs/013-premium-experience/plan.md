# Implementation Plan: Premium Look and Feel ("Relay")

**Branch**: `013-premium-experience` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

## Summary

Replace the 012 visual layer with the "Relay" design language (DESIGN.md at the repository root) without
touching routes, APIs or business rules: new tokens and fonts in `globals.css` and `app/layout.tsx`, the
shared UI primitives restyled once so all 88 screens inherit them, a calmer frame (sentence-case menu,
account menu), a new home page hero (the message journey band), generated imagery for sign-in and the
campaign moment, and GSAP for the few orchestrated moments, loaded lazily.

## Technical Context

- **Language/Version**: TypeScript 6.0, Next.js 16.4 (Turbopack), React 19.3, Tailwind CSS 4.3.
- **New dependency**: `gsap` 3.15.1 (published 2026-11-04; all plugins free since 3.13). No `@gsap/react`
  (its hook imports GSAP statically); a 40-line loader does the same with a dynamic import.
- **Removed dependency**: `motion` (unused since 012, R7).
- **Fonts**: Atkinson Hyperlegible Next and Mono, Bricolage Grotesque (OFL 1.1), Latin variable WOFF2
  files copied from Fontsource 5.3.0 into `app/fonts/` (Inter and Plus Jakarta Sans removed).
- **Images**: two originals generated for this project (tastepix: Nano Banana 2.1 and GPT Image 2.5 Fast),
  converted to WebP with sharp: 27 KB and 11 KB, in `src/assets/art/`.
- **Testing**: Vitest (unit, contrast), Playwright (e2e, screens project, motion-us3), web-perf budget.
- **Constraints**: +25 KB first-load JS per route against `main`; CLS < 0.1; 44 px touch below 1024 px;
  axe serious/critical none; the dev PC has 3.9 GB RAM, so heavy checks run in CI.

## Constitution Check

| Principle | Status |
|---|---|
| I. Official API & policy | Unchanged (no messaging change). |
| II. Original, no copying | Own palette, own art (generated for us, no logos or WhatsApp marks), own copy. Reference products are quality bars only. |
| III. Security & privacy | No new data, no external requests at run time (fonts and images self-hosted). |
| IV. Reliable messaging | Unchanged. |
| V. Test-first | Each story starts with failing tests: contrast pairs, GSAP loader (reduced motion), account menu, home band numbers, e2e updates. |
| VI. Observability | Unchanged. |
| VII. Simplicity | One animation library, lazy; primitives restyled in place; no new layers. |

## Key Decisions (research)

1. **Palette from the product's world** — lagoon (actions), mist (tinted surfaces), marigold (waiting on
   a person), read blue (read receipts, information), harbor ink (frame), iris (AI). Rejected: keeping the
   cool grey-blue neutral (generic), cream/terracotta (template tell).
2. **Type** — Atkinson Hyperlegible Next for everything people read and type (phone numbers, codes and
   names must be unambiguous: 0/O, 1/l/I); Bricolage Grotesque for headings and key numbers (character at
   display sizes); the Mono cut only for template variables, codes and keys. Rejected: Inter (default),
   a serif display (editorial template tell).
3. **GSAP only** — timelines (home band, sign-in), Flip (chat list reorder), count-ups. Loaded with
   `import('gsap')` inside effects, so it never enters first-load JS. Every animation sits inside
   `gsap.matchMedia('(prefers-reduced-motion: no-preference)')`; the final state renders first, GSAP only
   animates *from* it, so a slow or failed load shows the finished page.
4. **CSS for responses to actions** — press, hover, focus, open/close of Radix layers (`data-state`
   animations), the sliding tab marker; React `<ViewTransition>` stays for page changes (012).
5. **Account menu** — Radix DropdownMenu (already a dependency); e2e specs that clicked the loose links
   open the menu first.
6. **Ledger instead of cards** — one panel, hairline dividers, two columns on phones; each entry stays a
   link (the e2e and screen check rely on links with the label first in the name).

## Project Structure (changes)

```text
DESIGN.md                                   # the design system (new)
apps/web/src/app/globals.css                # tokens, base, motion, Radix layer animations
apps/web/src/app/layout.tsx                 # fonts
apps/web/src/app/fonts/                     # new WOFF2 + OFL licences
apps/web/src/assets/art/                    # generated images (new)
apps/web/src/lib/motion/gsap.ts             # lazy loader + useGsapMoment (new)
apps/web/src/components/ui/*                # primitives restyled
apps/web/src/components/shell/*             # menu, top bar, account menu (new), drawer
apps/web/src/components/overview/*          # journey band (new), ledger (new), first steps
apps/web/src/app/(auth)/layout.tsx          # sign-in with the art
apps/web/src/components/ui/key-moment.tsx   # campaign moment with the art
apps/web/src/components/inbox/*             # bubbles, composer, list reorder (FLIP)
apps/web/tests/, apps/web/e2e/              # tests first
```

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| GSAP (lazy) | Timelines, Flip and count-ups with one engine | CSS alone cannot sequence a multi-part drawing or FLIP a reordering list; Motion would be a second library and sits in first-load JS |
