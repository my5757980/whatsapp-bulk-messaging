import { CampaignState, ConsentStatus, ConversationState, MessageStatus, PAYMENT_DISPLAYS, TemplateStatus, UserStatus } from '@wbm/shared';
import { describe, expect, it } from 'vitest';
import { STATUS, statusStyle, type Tone } from '../src/lib/design/status';

// T010 (feature 012, FR-015, research R3): every status value of the shared enums has exactly one tone
// and one label. The web-only status unions are checked by the compiler (each table is a Record over
// its union), so a new value cannot be added without a style.
const TONES: Tone[] = ['success', 'info', 'progress', 'warning', 'danger', 'neutral', 'ai'];

const SHARED: Array<[keyof typeof STATUS, readonly string[]]> = [
  ['message', Object.values(MessageStatus)],
  ['campaign', Object.values(CampaignState)],
  ['template', Object.values(TemplateStatus)],
  ['consent', Object.values(ConsentStatus)],
  ['user', Object.values(UserStatus)],
  ['chat', Object.values(ConversationState)],
  ['payment', PAYMENT_DISPLAYS],
];

describe('status map', () => {
  it.each(SHARED)('covers every %s value', (domain, values) => {
    const table = STATUS[domain] as Record<string, unknown>;
    expect(values.filter((value) => !(value in table))).toEqual([]);
  });

  it('gives every entry a known tone and a non-empty label', () => {
    for (const [domain, table] of Object.entries(STATUS)) {
      for (const [value, style] of Object.entries(table)) {
        expect(TONES, `${domain}.${value}`).toContain(style.tone);
        expect(style.label.trim().length, `${domain}.${value}`).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the labels screens and tests already read', () => {
    expect(statusStyle('campaign', 'RUNNING').label).toBe('Running');
    expect(statusStyle('chat', 'INTERVENED').label).toBe('Taken');
    expect(statusStyle('chat', 'REQUESTING').label).toBe('Waiting for agent');
    expect(statusStyle('payment', 'PAID_LATE').label).toBe('Paid late');
  });

  it('shows one meaning for Delivered everywhere a message status appears', () => {
    expect(statusStyle('message', 'DELIVERED')).toEqual({ tone: 'progress', label: 'Delivered' });
  });

  it('falls back to a neutral, readable label for a value added later', () => {
    expect(statusStyle('campaign', 'NEW_STATE')).toEqual({ tone: 'neutral', label: 'New state' });
  });
});
