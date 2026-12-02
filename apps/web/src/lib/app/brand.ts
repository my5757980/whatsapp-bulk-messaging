import { PALETTE } from '../design/palette';

// Feature 011 (research R1): the installed app's colours and short name. Feature 012 gives them the
// Lagoon & Ink identity: the ink frame and the light background.

export const APP_THEME_COLOR = PALETTE.ink;
export const APP_BACKGROUND_COLOR = PALETTE.background;
export const DEFAULT_APP_NAME = 'WhatsApp Platform';

/** Home screens show about 12 characters: whole words up to that, else the name cut. */
export function shortName(name: string): string {
  if (name.length <= 12) return name;
  let short = '';
  for (const word of name.split(/\s+/)) {
    const next = short ? `${short} ${word}` : word;
    if (next.length > 12) break;
    short = next;
  }
  return short || name.slice(0, 12);
}
