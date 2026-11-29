// Feature 011 (research R1): the installed app's colours and short name.

export const APP_THEME_COLOR = '#008b52';
export const APP_BACKGROUND_COLOR = '#fcfcfc';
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
