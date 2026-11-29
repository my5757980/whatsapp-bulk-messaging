import { describe, expect, it } from 'vitest';
import { checkImportPhone } from '../../../src/modules/contacts/phone-import.js';

// T054 (feature 011, research R6, FR-030): the number check of a phone contact import.
describe('checkImportPhone', () => {
  it('turns mobiles into E.164 with the default country', () => {
    expect(checkImportPhone('+971501234567', 'AE')).toEqual({ ok: true, e164: '+971501234567', country: 'AE' });
    expect(checkImportPhone('050 123 4567', 'AE')).toEqual({ ok: true, e164: '+971501234567', country: 'AE' });
    expect(checkImportPhone('00971-50-123-4567', 'ae')).toEqual({ ok: true, e164: '+971501234567', country: 'AE' });
    expect(checkImportPhone('+44 7400 123456', 'AE')).toMatchObject({ ok: true, e164: '+447400123456' });
  });

  it('keeps numbers that may be mobiles', () => {
    expect(checkImportPhone('+1 650 253 0000', 'AE')).toMatchObject({ ok: true, e164: '+16502530000' });
  });

  it('skips landlines and toll-free numbers', () => {
    expect(checkImportPhone('+971 4 234 5678', 'AE')).toEqual({ ok: false, reason: 'not_mobile' });
    expect(checkImportPhone('+44 20 7183 8750', 'AE')).toEqual({ ok: false, reason: 'not_mobile' });
    expect(checkImportPhone('+1 800 555 1234', 'AE')).toEqual({ ok: false, reason: 'not_mobile' });
  });

  it('skips what is not a phone number', () => {
    expect(checkImportPhone('call me', 'AE')).toEqual({ ok: false, reason: 'invalid' });
    expect(checkImportPhone('+97150', 'AE')).toEqual({ ok: false, reason: 'invalid' });
    expect(checkImportPhone('   ', 'AE')).toEqual({ ok: false, reason: 'invalid' });
  });
});
