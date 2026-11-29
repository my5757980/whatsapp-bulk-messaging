import { parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js/max';

// Feature 011 (research R6, FR-030): the number check of a phone contact import. The full metadata
// tells mobiles from landlines, so landlines and other numbers WhatsApp cannot use are skipped. Types
// that may be mobile (FIXED_LINE_OR_MOBILE, as in the US) or are unknown are kept.

export type PhoneCheck = { ok: true; e164: string; country: string } | { ok: false; reason: 'invalid' | 'not_mobile' };

const NOT_MOBILE = new Set(['FIXED_LINE', 'TOLL_FREE', 'PREMIUM_RATE', 'SHARED_COST', 'UAN', 'VOICEMAIL', 'PAGER']);

export function checkImportPhone(raw: string, defaultCountry: string): PhoneCheck {
  let candidate = raw.trim().replace(/[\s().-]/g, '');
  if (candidate.startsWith('00')) candidate = `+${candidate.slice(2)}`;
  if (!candidate) return { ok: false, reason: 'invalid' };
  const parsed = parsePhoneNumberFromString(candidate, defaultCountry.toUpperCase() as CountryCode);
  if (!parsed || !parsed.isValid()) return { ok: false, reason: 'invalid' };
  const type = parsed.getType();
  if (type && NOT_MOBILE.has(type)) return { ok: false, reason: 'not_mobile' };
  return { ok: true, e164: parsed.number, country: parsed.country ?? defaultCountry.toUpperCase() };
}
