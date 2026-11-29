import { describe, expect, it } from 'vitest';
import { ALERT_KIND_FIELD, ALERT_KINDS, DEFAULT_ALERT_PREFERENCES, messageAlertKind, wantsAlert } from './alerts.js';

// T006 (feature 011, research R5): alert kinds, the member's switches and the message kind order.
describe('wantsAlert', () => {
  it('sends every kind to members without saved preferences', () => {
    for (const kind of ALERT_KINDS) {
      expect(wantsAlert(null, kind)).toBe(true);
      expect(wantsAlert(undefined, kind)).toBe(true);
      expect(wantsAlert({}, kind)).toBe(true);
    }
    expect(DEFAULT_ALERT_PREFERENCES.hideMessageText).toBe(false);
  });

  it('stops only the kind whose switch is off', () => {
    for (const kind of ALERT_KINDS) {
      const prefs = { ...DEFAULT_ALERT_PREFERENCES, [ALERT_KIND_FIELD[kind]]: false };
      for (const other of ALERT_KINDS) expect(wantsAlert(prefs, other)).toBe(other !== kind);
    }
  });

  it('has a distinct switch for each kind', () => {
    expect(new Set(Object.values(ALERT_KIND_FIELD)).size).toBe(ALERT_KINDS.length);
  });
});

describe('messageAlertKind', () => {
  it('makes the first message of a new or reopened chat a new chat for everyone', () => {
    expect(messageAlertKind({ newChat: true, ownerId: 'u1', memberId: 'u1' })).toBe('new_chat');
    expect(messageAlertKind({ newChat: true, ownerId: null, memberId: 'u2' })).toBe('new_chat');
  });

  it('separates the owner from the other members for later messages', () => {
    expect(messageAlertKind({ newChat: false, ownerId: 'u1', memberId: 'u1' })).toBe('my_chat_message');
    expect(messageAlertKind({ newChat: false, ownerId: 'u1', memberId: 'u2' })).toBe('other_chat_message');
    expect(messageAlertKind({ newChat: false, ownerId: null, memberId: 'u2' })).toBe('other_chat_message');
  });

  it('keeps the documented order of kinds', () => {
    expect(ALERT_KINDS).toEqual(['new_chat', 'my_chat_message', 'other_chat_message', 'waiting', 'assigned', 'mention']);
  });
});
