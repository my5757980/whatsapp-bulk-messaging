import { can, type AlertKind } from '@wbm/shared';
import { maskPhone } from '../../../common/phone/phone.js';
import type { PushDeviceKind, Role } from '../../../generated/prisma/client.js';

// Feature 011 (research R5, contracts/service-worker.md §3): what one alert says. Alerts carry the
// contact's name (or the masked phone for roles that see masked phones), the event and, unless the
// member hides it, the start of the message; never full numbers for those roles, codes or secrets.

/** Push texts stay short on lock screens (002 research R9; within FR-016's 100 characters). */
export const PUSH_PREVIEW_MAX = 80;

export interface AlertPayload {
  title: string;
  body: string;
  /** Opened on click: the phone app's chat for APP devices, the dashboard's for browsers. */
  url: string;
  /** One alert per chat on a device: a newer alert replaces the older one (FR-014). */
  tag: string;
  kind: AlertKind;
}

export interface AlertInput {
  kind: AlertKind;
  conversationId: string;
  contact: { name: string | null; phone: string | null };
  role: Role;
  deviceKind: PushDeviceKind;
  hideText?: boolean;
  /** The customer message's preview, for message kinds. */
  preview?: string;
  /** Who transferred the chat or mentioned the member. */
  byName?: string;
}

export function cut(text: string, max = PUSH_PREVIEW_MAX): string {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

export function chatUrl(conversationId: string, deviceKind: PushDeviceKind): string {
  return deviceKind === 'APP' ? `/m/chats/${conversationId}` : `/inbox?c=${conversationId}`;
}

export function alertPayload(input: AlertInput): AlertPayload {
  const phone = can(input.role, 'phones.full') ? input.contact.phone : maskPhone(input.contact.phone);
  const who = input.contact.name ?? phone ?? 'A customer';
  const base = { url: chatUrl(input.conversationId, input.deviceKind), tag: `chat-${input.conversationId}`, kind: input.kind };
  switch (input.kind) {
    case 'new_chat':
      return { ...base, title: cut(who), body: input.hideText ? 'New chat' : cut(input.preview ?? '') };
    case 'my_chat_message':
    case 'other_chat_message':
      return { ...base, title: cut(who), body: input.hideText ? 'New message' : cut(input.preview ?? '') };
    case 'waiting':
      return { ...base, title: 'Waiting for an agent', body: cut(`${who} asked to talk to a person`) };
    case 'assigned':
      return { ...base, title: 'Chat transferred to you', body: cut(`${input.byName ?? 'A colleague'} transferred the chat with ${who} to you`) };
    case 'mention':
      return { ...base, title: cut(`${input.byName ?? 'A colleague'} mentioned you`), body: cut(`In the chat with ${who}`) };
  }
}
