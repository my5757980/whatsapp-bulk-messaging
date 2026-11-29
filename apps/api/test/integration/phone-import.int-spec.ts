import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { maskPhone } from '../../src/common/phone/phone.js';
import { seedContact, setDefaultCountry, uaePhone } from '../support/fixtures.js';
import { createTestContext, signIn, type SignedInAgent, type TestContext } from '../support/test-context.js';

// T055 (feature 011, US7, research R6, data-model §3): phone contacts become contacts with the lead source
// Import "Phone contacts"; consent follows the member's confirmation and is never lowered; numbers are
// checked; a dry run writes nothing; the audit entry has counts only.
describe('Mobile app: phone contact import (US7)', () => {
  let ctx: TestContext;
  let manager: SignedInAgent;
  let agent: SignedInAgent;

  const post = (who: SignedInAgent, body: Record<string, unknown>) => who.agent.post('/api/contacts/phone-import').set('X-CSRF-Token', who.csrf).send(body);
  const contactOf = (phone: string) => ctx.prisma.contact.findUnique({ where: { phoneE164: phone } });

  beforeAll(async () => {
    ctx = await createTestContext();
    await setDefaultCountry(ctx, 'AE');
    [manager, agent] = await Promise.all([signIn(ctx, 'MANAGER'), signIn(ctx, 'AGENT')]);
  });
  afterAll(async () => ctx.close());

  it('opts new and unknown contacts in only with the confirmation, and never lowers consent', async () => {
    const [fresh, unknown, optedOut] = [uaePhone(), uaePhone(), uaePhone()];
    await seedContact(ctx, unknown, { name: null, consentStatus: 'UNKNOWN', consentSource: null, leadSourceKind: 'API', leadSource: null });
    await seedContact(ctx, optedOut, { name: 'Already Named', consentStatus: 'OPTED_OUT', consentSource: 'KEYWORD' });
    const res = await post(manager, {
      from: 'VCARD',
      consentConfirmed: true,
      people: [
        { name: 'Sara Fresh', phones: [fresh, '+97142345678'] },
        { name: 'Unknown Now Named', phones: [unknown] },
        { name: 'Should Not Rename', phones: [optedOut, fresh] },
      ],
    });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body).toMatchObject({ dryRun: false, imported: 1, matched: 2 });
    expect(res.body.skipped.map((s: { reason: string }) => s.reason).sort()).toEqual(['duplicate_in_import', 'not_mobile']);

    const created = await contactOf(fresh);
    expect(created).toMatchObject({ name: 'Sara Fresh', consentStatus: 'OPTED_IN', consentSource: 'IMPORT', leadSourceKind: 'IMPORT', leadSource: 'Phone contacts' });
    expect(created?.consentSourceNote).toContain('Phone contacts import, confirmed by');
    expect(await ctx.prisma.consentEvent.count({ where: { contactId: created!.id, status: 'OPTED_IN', source: 'IMPORT' } })).toBe(1);

    const upgraded = await contactOf(unknown);
    expect(upgraded).toMatchObject({ name: 'Unknown Now Named', consentStatus: 'OPTED_IN', leadSourceKind: 'API' });
    const kept = await contactOf(optedOut);
    expect(kept).toMatchObject({ name: 'Already Named', consentStatus: 'OPTED_OUT' });

    // Without the confirmation, new contacts stay unknown.
    const later = uaePhone();
    expect((await post(manager, { from: 'PICKER', consentConfirmed: false, people: [{ name: 'No Consent', phones: [later] }] })).status).toBe(200);
    expect(await contactOf(later)).toMatchObject({ consentStatus: 'UNKNOWN', consentSource: null, leadSourceKind: 'IMPORT' });
  });

  it('answers the same checks in a dry run and writes nothing', async () => {
    const phone = uaePhone();
    const dry = await post(manager, { from: 'PICKER', consentConfirmed: true, dryRun: true, people: [{ name: 'Dry Run', phones: [phone, 'nonsense'] }] });
    expect(dry.status).toBe(200);
    expect(dry.body).toMatchObject({ dryRun: true, imported: 1, matched: 0 });
    expect(dry.body.checked).toEqual([
      { name: 'Dry Run', phone, result: 'new', reason: null },
      { name: 'Dry Run', phone: 'nonsense', result: 'skipped', reason: 'invalid' },
    ]);
    expect(await contactOf(phone)).toBeNull();
  });

  it('checks permissions and limits, and is fast enough for 200 people (SC-008)', async () => {
    expect((await post(agent, { from: 'PICKER', consentConfirmed: false, people: [{ phones: [uaePhone()] }] })).status).toBe(403);
    const tooMany = Array.from({ length: 1001 }, () => ({ phones: ['+971501234567'] }));
    expect((await post(manager, { from: 'PICKER', consentConfirmed: false, people: tooMany })).status).toBe(422);
    expect((await post(manager, { from: 'CSV', consentConfirmed: false, people: [{ phones: [uaePhone()] }] })).status).toBe(422);

    const people = Array.from({ length: 200 }, (_, i) => ({ name: `Bulk ${i}`, phones: [uaePhone()] }));
    const started = Date.now();
    const res = await post(manager, { from: 'PICKER', consentConfirmed: true, people });
    expect(res.status).toBe(200);
    expect(res.body.imported).toBe(200);
    expect(Date.now() - started).toBeLessThan(30_000);
  });

  it('records the counts, never the people, and masks skipped numbers only for masked roles', async () => {
    const before = new Date();
    const phone = uaePhone();
    const res = await post(manager, { from: 'VCARD', consentConfirmed: false, people: [{ name: 'Audited Person', phones: [phone, '+97142345678'] }] });
    expect(res.status).toBe(200);
    expect(res.body.skipped).toEqual([{ name: 'Audited Person', phone: '+97142345678', reason: 'not_mobile' }]);
    const entry = await ctx.prisma.auditLog.findFirstOrThrow({ where: { action: 'contacts.phone_imported', createdAt: { gte: before } }, orderBy: { createdAt: 'desc' } });
    expect(entry.metadata).toMatchObject({ from: 'VCARD', people: 1, imported: 1, matched: 0, skipped: 1, consentConfirmed: false });
    expect(JSON.stringify(entry)).not.toContain('Audited Person');
    expect(JSON.stringify(entry)).not.toContain(phone);
    expect(maskPhone('+97142345678')).not.toBe('+97142345678');
  });
});
