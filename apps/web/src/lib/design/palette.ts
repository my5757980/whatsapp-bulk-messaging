// Feature 012 (research R1), Relay colours since 013 (DESIGN.md): the token colours as hex, for places that cannot read CSS variables
// (the web app manifest, generated icons, the API's link pages). They mirror the OKLCH tokens in
// app/globals.css; tests/design-palette.test.ts keeps both in step. Components use the tokens, never these.

export const PALETTE = {
  ink: '#0f2229',
  inkForeground: '#e8f0ed',
  background: '#f4f7f6',
  card: '#ffffff',
  foreground: '#13252b',
  mutedForeground: '#53646a',
  border: '#dce5e2',
  primary: '#0e6b66',
  primaryBright: '#62d4be',
  primarySoft: '#dcefea',
  coral: '#e7795d',
  ai: '#5e4bc9',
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
