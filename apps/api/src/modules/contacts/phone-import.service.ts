import { Body, Controller, HttpCode, Injectable, Optional, Post } from '@nestjs/common';
import { can, PhoneImportRequestSchema, type PhoneImportChecked, type PhoneImportResult, type PhoneImportSkipReason } from '@wbm/shared';
import { v7 as uuidv7 } from 'uuid';
import type { z } from 'zod';
import { Require } from '../../common/auth/permissions.guard.js';
import { ClientIp, CurrentUser, type RequestUser } from '../../common/auth/request-user.js';
import { MetricsService } from '../../common/metrics/metrics.service.js';
import { maskPhone } from '../../common/phone/phone.js';
import { PrismaService } from '../../common/prisma/prisma.service.js';
import { ZodValidationPipe } from '../../common/validation/zod.pipe.js';
import { Prisma } from '../../generated/prisma/client.js';
import { AuditService, type AuditActor } from '../audit/audit.service.js';
import { DripEvents } from '../growth/drips/drip-events.js';
import { PlatformEvents } from '../integrations/webhooks/platform-events.js';
import { SettingsService } from '../settings/settings.service.js';
import { AutoTagService } from './auto-tags.service.js';
import { ConsentService } from './consent.service.js';
import { checkImportPhone } from './phone-import.js';

type PhoneImportInput = z.output<typeof PhoneImportRequestSchema>;

/** The lead source label of contacts added from a phone (FR-030). */
export const PHONE_CONTACTS_LABEL = 'Phone contacts';

/**
 * Phone contacts into platform contacts (feature 011, US7, research R6, data-model §3). Only the
 * picked names and numbers arrive. Numbers are checked with the company's default country, matched
 * by E.164, and new ones created with the lead source Import "Phone contacts". Consent follows the
 * 001 import rule only when the member confirms it; an opt-out never changes. A dry run answers the
 * same checks for the preview and writes nothing.
 */
@Injectable()
export class PhoneImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly consent: ConsentService,
    private readonly dripEvents: DripEvents,
    private readonly platformEvents: PlatformEvents,
    private readonly autoTags: AutoTagService,
    private readonly audit: AuditService,
    @Optional() private readonly metrics?: MetricsService,
  ) {}

  async import(input: PhoneImportInput, member: Pick<RequestUser, 'id' | 'name' | 'role'>, actor: AuditActor): Promise<PhoneImportResult> {
    const { defaultCountryCode } = await this.settings.get();
    const shown = (raw: string) => (can(member.role, 'phones.full') ? raw : (maskPhone(raw) ?? raw));

    // Every number in order; the first time a number appears wins, later copies are skipped.
    const rows: Array<PhoneImportChecked & { e164: string | null }> = [];
    const wanted = new Map<string, { name: string | null; country: string }>();
    for (const person of input.people) {
      const name = person.name?.trim() || null;
      for (const raw of person.phones) {
        const check = checkImportPhone(raw, defaultCountryCode);
        let reason: PhoneImportSkipReason | null = null;
        if (!check.ok) reason = check.reason;
        else if (wanted.has(check.e164)) reason = 'duplicate_in_import';
        if (check.ok && !reason) wanted.set(check.e164, { name, country: check.country });
        rows.push({ name, phone: shown(raw), result: reason ? 'skipped' : 'new', reason, e164: check.ok && !reason ? check.e164 : null });
      }
    }

    const existing = wanted.size
      ? await this.prisma.contact.findMany({ where: { phoneE164: { in: [...wanted.keys()] } }, select: { id: true, phoneE164: true } })
      : [];
    const known = new Set(existing.map((c) => c.phoneE164));
    for (const row of rows) if (row.e164 && known.has(row.e164)) row.result = 'existing';
    const checked: PhoneImportChecked[] = rows.map(({ e164: _e164, ...row }) => row);
    const skipped = checked.filter((row) => row.result === 'skipped').map((row) => ({ name: row.name, phone: row.phone, reason: row.reason! }));
    const counts = { imported: wanted.size - known.size, matched: known.size };
    if (input.dryRun || wanted.size === 0) {
      if (!input.dryRun) await this.record(actor, input, counts, skipped.length);
      return { dryRun: input.dryRun, ...counts, skipped, checked };
    }

    const note = `Phone contacts import, confirmed by ${member.name}`.slice(0, 500);
    const confirmed = input.consentConfirmed;
    const saved = await this.prisma.$transaction(
      async (tx) => {
        const now = new Date();
        const values = [...wanted].map(
          ([e164, p]) => Prisma.sql`(${uuidv7()}::uuid, ${e164}, ${p.country}, ${p.name}, '{}'::jsonb,
            ${confirmed ? 'OPTED_IN' : 'UNKNOWN'}::"ConsentStatus", ${confirmed ? 'IMPORT' : null}::"ConsentSource", ${confirmed ? note : null},
            ${confirmed ? now : null}::timestamptz, ${PHONE_CONTACTS_LABEL}, 'IMPORT'::"LeadSourceKind", ${now}, ${now})`,
        );
        // Existing contacts keep their consent, tags and lead source; only an empty name is filled.
        const upserted = await tx.$queryRaw<Array<{ id: string; inserted: boolean }>>`
          INSERT INTO contacts (id, phone_e164, country_code, name, attributes, consent_status, consent_source, consent_source_note, consent_at, lead_source, lead_source_kind, created_at, updated_at)
          VALUES ${Prisma.join(values)}
          ON CONFLICT (phone_e164) DO UPDATE
             SET name = COALESCE(contacts.name, EXCLUDED.name),
                 updated_at = CASE WHEN contacts.name IS NULL AND EXCLUDED.name IS NOT NULL THEN EXCLUDED.updated_at ELSE contacts.updated_at END
          RETURNING id, (xmax = 0) AS inserted`;
        const created = upserted.filter((u) => u.inserted).map((u) => u.id);
        const matched = upserted.filter((u) => !u.inserted).map((u) => u.id);
        if (confirmed) {
          // The 001 import rule: events for the new opt-ins, and UNKNOWN contacts opted in; opt-outs never change.
          await this.consent.recordImportOptIns(
            tx,
            created.map((contactId) => ({ contactId, note })),
            matched.map((contactId) => ({ contactId, note })),
            member.id,
            now,
          );
        }
        // New contacts behave as from any import: drips (005), webhooks (006) and automatic tags (010).
        await this.dripEvents.recordCreated(tx, 'IMPORTED', created);
        await this.platformEvents.contactsCreated(tx, created, 'import');
        await this.autoTags.applyToMany(tx, 'CONTACT_CREATED', created, 'IMPORT');
        return { imported: created.length, matched: matched.length };
      },
      { maxWait: 10_000, timeout: 60_000 },
    );
    await this.record(actor, input, saved, skipped.length);
    return { dryRun: false, ...saved, skipped, checked };
  }

  /** FR-032: the counts and the confirmation only, never names or numbers; the same counts as metrics (R11). */
  private async record(actor: AuditActor, input: PhoneImportInput, counts: { imported: number; matched: number }, skipped: number): Promise<void> {
    this.metrics?.phoneImportsTotal.inc({ result: 'imported' }, counts.imported);
    this.metrics?.phoneImportsTotal.inc({ result: 'matched' }, counts.matched);
    this.metrics?.phoneImportsTotal.inc({ result: 'skipped' }, skipped);
    await this.audit.record(actor, 'contacts.phone_imported', { type: 'contacts' }, {
      from: input.from,
      people: input.people.length,
      imported: counts.imported,
      matched: counts.matched,
      skipped,
      consentConfirmed: input.consentConfirmed,
    });
  }
}

/** POST /contacts/phone-import (contracts/app-api.openapi.yaml). */
@Controller('contacts/phone-import')
export class PhoneImportController {
  constructor(private readonly phoneImport: PhoneImportService) {}

  @Post()
  @HttpCode(200)
  @Require('contacts.manage')
  import(@CurrentUser() user: RequestUser, @ClientIp() ip: string | null, @Body(new ZodValidationPipe(PhoneImportRequestSchema)) body: PhoneImportInput): Promise<PhoneImportResult> {
    return this.phoneImport.import(body, user, { userId: user.id, ip });
  }
}
