# Fonts (feature 013, DESIGN.md "Type")

Self-hosted variable fonts, loaded with `next/font/local` in `../layout.tsx`, so builds and pages
need no network (012 research R2).

| File | Font | Role | Source | Licence |
|---|---|---|---|---|
| `atkinson-hyperlegible-next-latin-wght-normal.woff2` | Atkinson Hyperlegible Next (variable weight, latin) | body, controls, data | `@fontsource-variable/atkinson-hyperlegible-next@5.3.0` | SIL Open Font License 1.1, see `OFL-AtkinsonHyperlegibleNext.txt` |
| `bricolage-grotesque-latin-wght-normal.woff2` | Bricolage Grotesque (variable weight, latin) | headings, key numbers | `@fontsource-variable/bricolage-grotesque@5.3.0` | SIL Open Font License 1.1, see `OFL-BricolageGrotesque.txt` |
| `atkinson-hyperlegible-mono-latin-wght-normal.woff2` | Atkinson Hyperlegible Mono (variable weight, latin) | codes, keys, template variables | `@fontsource-variable/atkinson-hyperlegible-mono@5.3.0` | SIL Open Font License 1.1, see `OFL-AtkinsonHyperlegibleMono.txt` |

The files were taken from the npm packages with `npm pack`; the packages are not dependencies. The
OFL allows bundling the fonts with the product; the licence texts must stay next to them. Arabic and
other scripts fall back to the system's fonts.
