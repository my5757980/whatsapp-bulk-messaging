# Quickstart: Seeing and Checking the Redesign (feature 012)

## 1. Preview the UI on a low-memory PC (no Docker)

`tools/demo-api` serves typed sample data on port 4000 in place of the NestJS API. Sign in with any
email and password.

```bash
npm run demo:api            # sample data on http://localhost:4000 (dev only; never in images)
npm run dev -w @wbm/web     # http://localhost:3000
```

The demo data fills these screens: sign-in, home, campaigns, live chat, contacts and the phone app.
Other screens show their designed empty states. For real data, run the full stack (root
README → Getting started).

## 2. Automated checks

| Check | Command | Proves |
|---|---|---|
| Contrast, status map, illustrations, pane rules | `npm test -w @wbm/web` | FR-015, FR-032 (token pairs), FR-005 |
| Overview figures and first steps | `npm run test:integration -w @wbm/api -- overview first-steps` | FR-027–FR-029, SC-009 |
| Link page, widget defaults, first steps | `npm test -w @wbm/api -- links widget overview` | US6, US4 |
| Overview contract | `npm run test:contract -w @wbm/api` | the two routes |
| Every screen × 11 widths, touch, axe, reduced motion, screenshots | `npm run test:e2e -w @wbm/web -- --project=screens` (runs after `chromium` and `phone`) | SC-001–SC-004, SC-006 |
| Home page per role | the `home-us5` e2e spec | US5 |
| Motion, empty states, public pages | the `motion-us3`, `empty-us4` and `public-us6` e2e specs | US3, US4, US6 |
| Existing behaviour | the full e2e suite (93 specs before 012) | SC-008 |
| Bundle budget | `npm run perf:web-bundle` after `next build` | FR-034 |
| Web vitals | `npm run perf:web-vitals` (production build + demo API) | SC-005 |

In CI, the `screens` screenshots are uploaded as the **screens** artifact: 390, 1280 and 1920 px
for every route. The product owner reviews them from the run page.

## 3. Manual checks (release checklist)

- **Real devices:**
  - a 360 px Android phone, an iPhone, an iPad in both orientations, a 1366 px laptop, and a
    2560 px monitor;
  - walk sign-in → home → campaign → live chat → flow → settings.
- **Reduced motion:** turn it on in the operating system, and check that nothing moves.
- **Zoom:** 200% in the browser on a laptop gives the small-screen layouts with no breakage.
- **Originality:** the review against the competitor notes (SC-010).
- **Team review:** five team members, five tasks each, and a rating of at least 4/5 (SC-007).
