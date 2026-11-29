import { z } from 'zod';

// Feature 011: limits shared by the phone app and the api (research R4, R6; data-model.md §3–§4).

/** Phone contact imports (POST /contacts/phone-import). */
export const PHONE_IMPORT_MAX_PEOPLE = 1000;
export const PHONE_IMPORT_MAX_PHONES = 10;
export const PHONE_IMPORT_MAX_NAME = 120;
export const PHONE_IMPORT_MAX_PHONE_LENGTH = 30;

/** What the phone keeps for offline reading. */
export const APP_CACHE_CHATS = 20;
export const APP_CACHE_ITEMS = 50;
export const APP_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export const PHONE_IMPORT_SOURCES = ['PICKER', 'VCARD'] as const;
export type PhoneImportSource = (typeof PHONE_IMPORT_SOURCES)[number];

export const PHONE_IMPORT_SKIP_REASONS = ['invalid', 'not_mobile', 'duplicate_in_import'] as const;
export type PhoneImportSkipReason = (typeof PHONE_IMPORT_SKIP_REASONS)[number];

export const PhoneImportRequestSchema = z.strictObject({
  from: z.enum(PHONE_IMPORT_SOURCES),
  consentConfirmed: z.boolean(),
  dryRun: z.boolean().default(false),
  people: z
    .array(
      z.strictObject({
        name: z.string().trim().max(PHONE_IMPORT_MAX_NAME).nullable().optional(),
        phones: z.array(z.string().trim().min(3).max(PHONE_IMPORT_MAX_PHONE_LENGTH)).min(1).max(PHONE_IMPORT_MAX_PHONES),
      }),
    )
    .min(1)
    .max(PHONE_IMPORT_MAX_PEOPLE),
});
export type PhoneImportRequest = z.input<typeof PhoneImportRequestSchema>;

export interface PhoneImportChecked {
  name: string | null;
  /** The number as given; masked for roles that see masked phones. */
  phone: string;
  result: 'new' | 'existing' | 'skipped';
  reason: PhoneImportSkipReason | null;
}

export interface PhoneImportResult {
  dryRun: boolean;
  imported: number;
  matched: number;
  skipped: Array<{ name: string | null; phone: string; reason: PhoneImportSkipReason }>;
  checked: PhoneImportChecked[];
}
