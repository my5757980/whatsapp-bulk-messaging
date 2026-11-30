# Release checklist: Responsive Redesign (feature 012, T090)

**Purpose**: what must be true before the redesign is merged to `main`. Automated gates come first;
the people-based checks follow and are signed by name and date.

## 1. Automated gates (CI on the branch pull request)

- [x] `build-test` green: lint, type-check, unit, contract and integration tests (overview, first steps,
  RBAC, OpenAPI).
- [x] `e2e-smoke` green: every 001–011 spec with only selector and landing changes (SC-008), and the 012
  specs `responsive-us1-*`, `identity-us2`, `motion-us3`, `empty-us4`, `home-us5`, `public-us6`.
- [x] `screens` project: every route in `e2e/screens-inventory.ts` marked `ready: true`, and no overflow,
  touch-size, axe, reduced-motion or pattern failure at any of the 11 widths (SC-001–SC-004).
- [x] `web-perf` green: each route's first-load JS within +25 KB of `main`; LCP ≤ 2.5 s, INP ≤ 200 ms and
  CLS < 0.1 on the throttled phone for sign-in, home, campaigns, live chat and the phone app (SC-005).
- [x] Secret scan and Docker images green.

**CI rounds**: record each round's commit and result here until all gates are green in one run.

| Round | Commit | build-test | e2e-smoke | screens | web-perf | Notes |
|---|---|---|---|---|---|---|
| 1 | 2f2a768 | pass | 1 flaky (service worker) | did not run | fail | `/` +40.2 KB, home CLS 0.473 |
| 2 | cc12c26 | pass | — | — | fail | `/` +27.9 KB (motion library gone, trend drawn later); CLS 0.000 |
| 3 | df5a40e | pass | pass (2 flaky) | 87 screens reported | **pass** | `@wbm/shared` free of side effects; one e2e retry in CI |
| 4 | 0b931ed | pass | fail (page-change timing) | 87 screens reported | pass | no zod on the home page |
| 5 | d0c4af2 | pass | pass | 16 screens reported | pass | first screen fixes: touch sizes, names, scroll boxes, 320 px pages |
| 6 | bdba359 | pass | pass (3 flaky) | 16 screens reported | pass | the motion checks time the motion itself |
| 7 | 5b072b7 | pass | fail (screens only) | strict: 87 of 88 pass | pass | every screen `ready`; left: the carousel cards on `/templates/samples` took no keyboard focus |
| 8 | 989f723 | pass | pass (no flaky spec) | strict: 88 of 88 pass | pass | **every gate green in one run** (2026-11-30) |

**web-perf results (T088, SC-005, FR-034), run of 0b931ed:**

- First-load JS against `main` (gzip, budget +25 KB): the largest growth is `/_not-found` +18.1 KB,
  then `/invite/[token]` +12.8 KB, `/login` +10.4 KB, `/campaigns/new` +8.8 KB, `/flows` +7.7 KB and
  the home page `/` +7.4 KB (held to main's `/campaigns`). Every other route grew less.
- Web vitals on a throttled phone (production build, demo API):

  | Screen | LCP | INP | CLS |
  |---|---|---|---|
  | Sign-in | 528 ms | 32 ms | 0.000 |
  | Home | 1792 ms | 72 ms | 0.000 |
  | Campaigns | 1564 ms | 80 ms | 0.000 |
  | Live chat | 1556 ms | 64 ms | 0.000 |
  | Phone chats | 1632 ms | 24 ms | 0.003 |

## 2. Product owner's review of the screens artifact

- [ ] Download the **screens** artifact from the green run (390, 1280 and 1920 px of every route).
- [ ] Every screen reads well at the three widths: nothing cut off, no stray scroll bars, the right
  pattern (list, detail, form, wizard, panes, canvas, home, guide, print).
- [ ] Empty states, skeletons and the home page look finished.

Reviewed by: ______________________ Date: ____________

## 3. Real-device checks

On each device, walk sign-in → home → a campaign → live chat → a flow → settings, then the phone app.

- [ ] A 360 px Android phone (Chrome), also installed as the app.
- [ ] An iPhone (Safari), also from the home screen.
- [ ] An iPad, portrait and landscape.
- [ ] A 1366 px laptop, also at 200% zoom (the small-screen layouts, no breakage).
- [ ] A 2560 px monitor.
- [ ] Reduced motion turned on in the operating system: nothing moves.
- [ ] Printing a report and a QR poster: no app frame, nothing missing.

Checked by: ______________________ Date: ____________

## 4. Team review (SC-007)

- [ ] At least five office team members, each on a phone and a computer, each doing five tasks (send a
  campaign, reply in live chat, find a contact, check a report, change a setting).
- [ ] Average rating of at least 4 out of 5 for "looks professional" and "easy on my screen".
- [ ] Problems found are fixed, or recorded with an owner.

| Member | Device(s) | Tasks done | Rating | Notes |
|---|---|---|---|---|
| | | | | |

## 5. Originality sign-off (SC-010)

- [ ] A reviewer compares the screens artifact with the public competitor notes in
  `docs/research/aisensy/` and finds no copied layout, colour, text or artwork
  (`checklists/originality.md` lists each element's origin).

Signed by: ______________________ Date: ____________
