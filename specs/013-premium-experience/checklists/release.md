# Release checklist: Premium Look and Feel — Relay (feature 013, T036)

**Purpose**: what must be true before Relay is merged to `main`. Automated gates first; the people checks
follow and are signed by name and date.

## 1. Automated gates (CI on pull request #16)

- [ ] `build-test` green: lint, type-check, unit tests (contrast pairs, GSAP loader, journey, FLIP), API
  unit tests for the public pages.
- [ ] `e2e-smoke` green, with the strict screen check on all 88 screens at 11 widths (overflow, 44 px touch
  targets, axe, layout pattern) and motion-us3 (reduced motion, page change ≤ 400 ms, CLS < 0.1).
- [ ] `web-perf` green: first-load JavaScript within +25 KB of `main` on every route (GSAP stays out of
  first loads); LCP ≤ 2.5 s, INP ≤ 200 ms, CLS < 0.1 on the throttled phone.
- [ ] Secret scan and Docker images green.

**CI rounds**

| Round | Commit | build-test | e2e-smoke | screens | web-perf | Notes |
|---|---|---|---|---|---|---|
| 1 | d96158f | fail (audit) | skipped | skipped | skipped | new critical advisory for cross-spawn on every branch |
| 2 | 99b9cbd | fail (types) | skipped | skipped | skipped | image imports had no types in CI (next-env.d.ts is generated) |
| 3 | 0ad48eb | pass | fail | 74 screens: one axe issue each | **pass** | the account button's name did not start with the visible name (label in name) and its "Account" label clashed with the Account field; "Reply tools" clashed with the Reply box; long template names at 320 px |
| 4 | 8cbe74a | pass | 4 failed, 1 flaky | **88 of 88 pass** | pass | old colours in public-us6; page-change median of two samples (301, 464 ms); phone service worker control |
| 5 | 9574211 | pass | pass (2 flaky) | **88 of 88 pass** | pass | **every gate green in one run** |
| 6 | a81ef37 | pass | pass (no flaky spec) | **88 of 88 pass** | pass | tabs thumb, select and tooltip animation, empty-state mist plate, marigold unread counts |
| 7 | 03b2b00 | fail (audit) | skipped | skipped | skipped | new high advisories for minimatch (under @nestjs/cli) on every branch |
| 8 | d4c5212 | pass | 2 failed | **88 of 88 pass** | pass | flows-us3 clicked "Start a flow" on the chat still on screen while the next one loaded; app-us1 reloaded before the service worker was active (the e2e server runs next dev) |
| 9 | 4ce28af | pass | 1 failed | **88 of 88 pass** | pass | flows-us3 and app-us1 pass; the page-change check timed the runner, not the motion (347-505 ms for a 260 ms animation) |
| 10 | (next) | | | | | the page-change check reads the transition's own animation timing, and still fails a transition that has not settled in 1.5 s |

## 2. Owner's review (on the running app)

- [ ] Sign-in, home, live chat, campaigns, contacts and settings at 390 px, a tablet and a laptop look
  finished, and the identity reads as our own (not a template, not WhatsApp's brand).
- [ ] The two generated pictures (sign-in, campaign sent) are approved for use.
- [ ] Reduced motion turned on in the operating system: nothing moves.

## 3. Real devices

- [ ] A 360 px Android phone, an iPhone, an iPad and a 1366 px laptop at 100% and 200% zoom.

## 4. Sign-off

- [ ] Originality: the screens are compared with the public competitor notes in `docs/research/aisensy/`;
  nothing is copied (constitution II).
- [ ] Merge only on the owner's yes.
