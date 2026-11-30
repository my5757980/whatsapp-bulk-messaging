# Fonts (feature 012)

Self-hosted variable fonts, loaded with `next/font/local` in `../layout.tsx`, so builds and pages
need no network (research R2).

| File | Font | Source | Licence |
|---|---|---|---|
| `inter-latin-wght-normal.woff2` | Inter (variable weight, latin) | `@fontsource-variable/inter@5.3.0` | SIL Open Font License 1.1, see `OFL-Inter.txt` |
| `plus-jakarta-sans-latin-wght-normal.woff2` | Plus Jakarta Sans (variable weight, latin) | `@fontsource-variable/plus-jakarta-sans@5.3.0` | SIL Open Font License 1.1, see `OFL-PlusJakartaSans.txt` |

The files were taken from the npm packages with `npm pack`; the packages are not dependencies. The
OFL allows bundling the fonts with the product; the licence texts must stay next to them.
