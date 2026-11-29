import { PHONE_IMPORT_MAX_NAME, PHONE_IMPORT_MAX_PEOPLE, PHONE_IMPORT_MAX_PHONES } from './app.js';

// Feature 011 (research R6): reads the people in contact card files (vCard 2.1, 3.0 and 4.0) as phones
// and iCloud export them. Only names and phone numbers are kept; every other property is ignored, so
// nothing else from the address book leaves the phone (FR-031). Parsing runs in the browser.

export interface VCardPhone {
  value: string;
  /** Lower-case types such as "cell", "home", "voice". */
  types: string[];
}

export interface VCardPerson {
  name: string | null;
  phones: VCardPhone[];
}

interface Property {
  name: string;
  params: Array<{ key: string | null; value: string }>;
  value: string;
}

/** Splits on a separator outside double quotes. */
function splitOutsideQuotes(text: string, separator: string): string[] {
  const parts: string[] = [];
  let current = '';
  let quoted = false;
  for (const char of text) {
    if (char === '"') quoted = !quoted;
    if (char === separator && !quoted) {
      parts.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  parts.push(current);
  return parts;
}

function firstColonOutsideQuotes(line: string): number {
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') quoted = !quoted;
    else if (line[i] === ':' && !quoted) return i;
  }
  return -1;
}

function isQuotedPrintable(line: string): boolean {
  const colon = firstColonOutsideQuotes(line);
  const head = (colon < 0 ? line : line.slice(0, colon)).toUpperCase();
  return /(^|;)(ENCODING=)?QUOTED-PRINTABLE(;|$)/.test(head);
}

/** Joins folded lines (a leading space or tab) and quoted-printable soft line breaks (a trailing "="). */
function logicalLines(text: string): string[] {
  const lines: string[] = [];
  for (const raw of text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)) {
    const last = lines.length - 1;
    const previous = lines[last];
    if (previous !== undefined && (raw.startsWith(' ') || raw.startsWith('\t'))) {
      lines[last] = previous + raw.slice(1);
    } else if (previous !== undefined && previous.endsWith('=') && isQuotedPrintable(previous)) {
      lines[last] = previous.slice(0, -1) + raw.replace(/^[ \t]/, '');
    } else {
      lines.push(raw);
    }
  }
  return lines;
}

function parseProperty(line: string): Property | null {
  const colon = firstColonOutsideQuotes(line);
  if (colon <= 0) return null;
  const [rawName = '', ...rawParams] = splitOutsideQuotes(line.slice(0, colon), ';');
  // Group prefixes such as "item1.TEL" name the same property.
  const name = rawName.slice(rawName.lastIndexOf('.') + 1).trim().toUpperCase();
  const params = rawParams
    .filter((p) => p.trim() !== '')
    .map((p) => {
      const eq = p.indexOf('=');
      return eq < 0 ? { key: null, value: p.trim() } : { key: p.slice(0, eq).trim().toUpperCase(), value: p.slice(eq + 1).trim().replace(/^"|"$/g, '') };
    });
  return { name, params, value: line.slice(colon + 1) };
}

function param(property: Property, key: string): string | null {
  return property.params.find((p) => p.key === key)?.value ?? null;
}

function decodeQuotedPrintable(value: string, charset: string | null): string {
  const bytes: number[] = [];
  for (let i = 0; i < value.length; i++) {
    const hex = value.slice(i + 1, i + 3);
    if (value[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(hex)) {
      bytes.push(parseInt(hex, 16));
      i += 2;
    } else {
      const code = value.charCodeAt(i);
      if (code < 0x80) bytes.push(code);
      else bytes.push(...new TextEncoder().encode(value[i]));
    }
  }
  let decoder: TextDecoder;
  try {
    decoder = new TextDecoder(charset ?? 'utf-8');
  } catch {
    decoder = new TextDecoder('utf-8');
  }
  return decoder.decode(new Uint8Array(bytes));
}

function textValue(property: Property): string {
  const encoding = (param(property, 'ENCODING') ?? '').toUpperCase();
  const bare = property.params.some((p) => p.key === null && p.value.toUpperCase() === 'QUOTED-PRINTABLE');
  return encoding === 'QUOTED-PRINTABLE' || bare ? decodeQuotedPrintable(property.value, param(property, 'CHARSET')) : property.value;
}

/** Removes vCard escapes (\, \; \\ \n). */
function unescape(text: string): string {
  return text.replace(/\\([\\,;nN])/g, (_, c: string) => (c === 'n' || c === 'N' ? ' ' : c));
}

/** Splits structured values such as N on unescaped semicolons. */
function components(text: string): string[] {
  return text.split(/(?<!\\);/).map((part) => unescape(part).trim());
}

function nameFromN(value: string): string | null {
  const [family = '', given = '', additional = '', prefix = '', suffix = ''] = components(value);
  const name = [prefix, given, additional, family, suffix].filter(Boolean).join(' ').trim();
  return name || null;
}

function phoneTypes(property: Property): string[] {
  const types = new Set<string>();
  for (const p of property.params) {
    if (p.key === 'TYPE') for (const t of p.value.split(',')) if (t.trim()) types.add(t.trim().toLowerCase());
    if (p.key === null && p.value.toUpperCase() !== 'QUOTED-PRINTABLE') types.add(p.value.toLowerCase());
  }
  return [...types];
}

function phoneValue(property: Property): string {
  let value = unescape(textValue(property)).trim();
  if (/^tel:/i.test(value)) value = value.slice(4).split(';')[0] ?? '';
  return value.trim();
}

const cut = (text: string, max: number) => (text.length <= max ? text : text.slice(0, max).trim());

/**
 * The people in a contact card file, in file order. Cards without a phone number are skipped; at
 * most 1,000 people and 10 numbers each are kept, and names are cut to 120 characters.
 */
export function parseVCards(text: string): VCardPerson[] {
  const people: VCardPerson[] = [];
  let card: { fn: string | null; n: string | null; phones: VCardPhone[] } | null = null;
  const finish = () => {
    if (card && card.phones.length > 0 && people.length < PHONE_IMPORT_MAX_PEOPLE) {
      const name = card.fn ?? card.n;
      people.push({ name: name ? cut(name, PHONE_IMPORT_MAX_NAME) : null, phones: card.phones });
    }
    card = null;
  };

  for (const line of logicalLines(text)) {
    const property = parseProperty(line);
    if (!property) continue;
    const value = property.value.trim().toUpperCase();
    if (property.name === 'BEGIN' && value === 'VCARD') {
      finish();
      card = { fn: null, n: null, phones: [] };
      continue;
    }
    if (property.name === 'END' && value === 'VCARD') {
      finish();
      continue;
    }
    if (!card) continue;
    if (property.name === 'FN') {
      const fn = unescape(textValue(property)).trim();
      card.fn = fn || null;
    } else if (property.name === 'N') {
      card.n = nameFromN(textValue(property));
    } else if (property.name === 'TEL') {
      const phone = phoneValue(property);
      if (phone && card.phones.length < PHONE_IMPORT_MAX_PHONES && !card.phones.some((p) => p.value === phone)) {
        card.phones.push({ value: phone, types: phoneTypes(property) });
      }
    }
  }
  // A file cut off before its last END:VCARD still gives the people read so far.
  finish();
  return people;
}
