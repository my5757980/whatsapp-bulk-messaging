import { describe, expect, it } from 'vitest';
import { maskPhone } from '../../../src/common/phone/phone.js';
import { alertPayload, chatUrl, PUSH_PREVIEW_MAX } from '../../../src/modules/inbox/notifications/alert-payload.js';

// T029 (feature 011, research R5, contracts/service-worker.md §3): what each alert says, for each role
// and device kind.
const PHONE = '+971501234567';
const base = { conversationId: 'c1', contact: { name: null, phone: PHONE }, deviceKind: 'BROWSER' as const };

describe('alertPayload', () => {
  it('names the contact, or the phone (masked for agents), for message kinds', () => {
    const admin = alertPayload({ ...base, kind: 'my_chat_message', role: 'ADMIN', preview: 'Is the blue sofa available?' });
    expect(admin).toEqual({ title: PHONE, body: 'Is the blue sofa available?', url: '/inbox?c=c1', tag: 'chat-c1', kind: 'my_chat_message' });
    const agent = alertPayload({ ...base, kind: 'other_chat_message', role: 'AGENT', preview: 'Hi' });
    expect(agent.title).toBe(maskPhone(PHONE));
    expect(JSON.stringify(agent)).not.toContain(PHONE);
    const named = alertPayload({ ...base, contact: { name: 'Sara Khan', phone: PHONE }, kind: 'new_chat', role: 'AGENT', preview: 'Hello' });
    expect(named).toMatchObject({ title: 'Sara Khan', body: 'Hello', kind: 'new_chat' });
  });

  it('hides the message text when the member asks', () => {
    expect(alertPayload({ ...base, kind: 'my_chat_message', role: 'ADMIN', preview: 'Secret order 1234', hideText: true }).body).toBe('New message');
    expect(alertPayload({ ...base, kind: 'new_chat', role: 'ADMIN', preview: 'Secret order 1234', hideText: true }).body).toBe('New chat');
  });

  it('cuts long previews to 80 characters', () => {
    const body = alertPayload({ ...base, kind: 'other_chat_message', role: 'ADMIN', preview: 'x'.repeat(300) }).body;
    expect(body).toHaveLength(PUSH_PREVIEW_MAX);
    expect(body.endsWith('…')).toBe(true);
  });

  it('describes waiting, transfers and mentions without message text', () => {
    expect(alertPayload({ ...base, kind: 'waiting', role: 'AGENT' })).toMatchObject({ title: 'Waiting for an agent', body: `${maskPhone(PHONE)} asked to talk to a person` });
    expect(alertPayload({ ...base, kind: 'assigned', role: 'ADMIN', byName: 'Omar' })).toMatchObject({ title: 'Chat transferred to you', body: `Omar transferred the chat with ${PHONE} to you` });
    expect(alertPayload({ ...base, kind: 'mention', role: 'MANAGER', byName: 'Omar' })).toMatchObject({ title: 'Omar mentioned you', body: `In the chat with ${PHONE}` });
  });

  it('opens the phone app for app devices and the dashboard for browsers', () => {
    expect(chatUrl('c9', 'APP')).toBe('/m/chats/c9');
    expect(chatUrl('c9', 'BROWSER')).toBe('/inbox?c=c9');
    expect(alertPayload({ ...base, deviceKind: 'APP', kind: 'waiting', role: 'ADMIN' }).url).toBe('/m/chats/c1');
  });
});
