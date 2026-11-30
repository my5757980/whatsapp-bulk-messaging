// Feature 012 (research R1): the Lagoon & Ink colours as hex, for places that cannot read CSS variables
// (the web app manifest, generated icons, the API's link pages). They mirror the OKLCH tokens in
// app/globals.css; tests/design-palette.test.ts keeps both in step. Components use the tokens, never these.

export const PALETTE = {
  ink: '#0f1b2b',
  inkForeground: '#edf2f9',
  background: '#f8fafd',
  card: '#ffffff',
  foreground: '#10171f',
  mutedForeground: '#5c646f',
  border: '#dee2e7',
  primary: '#007d65',
  primaryBright: '#27b892',
  primarySoft: '#dff9ef',
  coral: '#f07456',
  ai: '#6554cd',
} as const;

/** The CSS token each colour mirrors. */
export const PALETTE_TOKENS: Record<keyof typeof PALETTE, string> = {
  ink: 'ink',
  inkForeground: 'ink-foreground',
  background: 'background',
  card: 'card',
  foreground: 'foreground',
  mutedForeground: 'muted-foreground',
  border: 'border',
  primary: 'primary',
  primaryBright: 'primary-bright',
  primarySoft: 'primary-soft',
  coral: 'coral',
  ai: 'ai',
};
