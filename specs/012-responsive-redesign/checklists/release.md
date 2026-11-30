# Release checklist: Responsive Redesign (feature 012, T090)

**Purpose**: what must be true before the redesign is merged to `main`. Automated gates come first;
the people-based checks follow and are signed by name and date.

## 1. Automated gates (CI on the branch pull request)

- [ ] `build-test` green: lint, type-check, unit, contract and integration tests (overview, first steps,
  RBAC, OpenAPI).
- [ ] `e2e-smoke` green: every 001–011 spec with only selector and landing changes (SC-008), and the 012
  specs `responsive-us1-*`, `identity-us2`, `motion-us3`, `empty-us4`, `home-us5`, `public-us6`.
- [ ] `screens` project: every route in `e2e/screens-inventory.ts` marked `ready: true`, and no overflow,
  touch-size, axe, reduced-motion or pattern failure at any of the 11 widths (SC-001–SC-004).
- [ ] `web-perf` green: each route's first-load JS within +25 KB of `main`; LCP ≤ 2.5 s, INP ≤ 200 ms and
  CLS < 0.1 on the throttled phone for sign-in, home, campaigns, live chat and the phone app (SC-005).
- [ ] Secret scan and Docker images green.

**CI rounds**: record each round's commit and result here until all gates are green in one run.

| Round | Commit | build-test | e2e-smoke | screens | web-perf | Notes |
|---|---|---|---|---|---|---|
| 1 | | | | | | |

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
