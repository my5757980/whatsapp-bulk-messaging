import { describe, expect, it } from 'vitest';
import { PhoneImportRequestSchema } from './app.js';

// T008 (feature 011): the phone import request shared by the web app and the api (contracts/app-api.openapi.yaml).
describe('PhoneImportRequestSchema', () => {
  const person = { name: 'Sara', phones: ['+971501234567'] };

  it('accepts picked people and defaults dryRun to false', () => {
    const parsed = PhoneImportRequestSchema.parse({ from: 'PICKER', consentConfirmed: true, people: [person, { phones: ['0501234567'] }] });
    expect(parsed.dryRun).toBe(false);
    expect(parsed.people).toHaveLength(2);
  });

  it('refuses unknown fields, empty lists and the limits', () => {
    const base = { from: 'VCARD', consentConfirmed: false };
    expect(PhoneImportRequestSchema.safeParse({ ...base, people: [] }).success).toBe(false);
    expect(PhoneImportRequestSchema.safeParse({ ...base, people: [person], extra: 1 }).success).toBe(false);
    expect(PhoneImportRequestSchema.safeParse({ ...base, people: [{ ...person, email: 'x' }] }).success).toBe(false);
    expect(PhoneImportRequestSchema.safeParse({ ...base, people: Array.from({ length: 1001 }, () => person) }).success).toBe(false);
    expect(PhoneImportRequestSchema.safeParse({ ...base, people: [{ phones: Array.from({ length: 11 }, () => '+971501234567') }] }).success).toBe(false);
    expect(PhoneImportRequestSchema.safeParse({ ...base, people: [{ name: 'x'.repeat(121), phones: ['+971501234567'] }] }).success).toBe(false);
    expect(PhoneImportRequestSchema.safeParse({ ...base, people: [{ phones: ['1'.repeat(31)] }] }).success).toBe(false);
    expect(PhoneImportRequestSchema.safeParse({ from: 'CSV', consentConfirmed: false, people: [person] }).success).toBe(false);
  });
});
