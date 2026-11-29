// Feature 011 (research R5): the kinds of live chat alerts and each member's switches. With every
// switch on, members get the same alerts as in feature 002; a member can quiet each kind and hide the
// message text. The switches live on notification_preferences and apply to all of a member's devices.

export const ALERT_KINDS = ['new_chat', 'my_chat_message', 'other_chat_message', 'waiting', 'assigned', 'mention'] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];

/** The kinds a customer message can raise, in the order they are tried. */
export type MessageAlertKind = Extract<AlertKind, 'new_chat' | 'my_chat_message' | 'other_chat_message'>;

export const ALERT_KIND_LABELS: Record<AlertKind, { label: string; hint: string }> = {
  new_chat: { label: 'New chats', hint: 'The first message of a new chat, or of a chat that starts again' },
  my_chat_message: { label: 'Messages in my chats', hint: 'Customer messages in chats you took over or that were transferred to you' },
  other_chat_message: { label: 'Messages in other chats', hint: 'Customer messages in chats nobody has taken, or that a colleague has' },
  waiting: { label: 'Waiting for an agent', hint: 'A customer asks to talk to a person' },
  assigned: { label: 'Chats transferred to me', hint: 'A colleague transfers a chat to you' },
  mention: { label: 'Mentions', hint: 'A colleague mentions you in a note' },
};

export interface AlertSwitches {
  alertNewChat: boolean;
  alertMyChatMessage: boolean;
  alertOtherChatMessage: boolean;
  alertWaiting: boolean;
  alertAssigned: boolean;
  alertMention: boolean;
}

export interface AlertPreferences extends AlertSwitches {
  hideMessageText: boolean;
}

/** The preference field that switches each kind. */
export const ALERT_KIND_FIELD: Record<AlertKind, keyof AlertSwitches> = {
  new_chat: 'alertNewChat',
  my_chat_message: 'alertMyChatMessage',
  other_chat_message: 'alertOtherChatMessage',
  waiting: 'alertWaiting',
  assigned: 'alertAssigned',
  mention: 'alertMention',
};

/** Members without a saved row get these (every kind on, the message text shown). */
export const DEFAULT_ALERT_PREFERENCES: AlertPreferences = {
  alertNewChat: true,
  alertMyChatMessage: true,
  alertOtherChatMessage: true,
  alertWaiting: true,
  alertAssigned: true,
  alertMention: true,
  hideMessageText: false,
};

export function wantsAlert(prefs: Partial<AlertPreferences> | null | undefined, kind: AlertKind): boolean {
  const field = ALERT_KIND_FIELD[kind];
  return prefs?.[field] ?? DEFAULT_ALERT_PREFERENCES[field];
}

/**
 * The one kind a customer message raises for a member: the first message of a new or reopened chat
 * is `new_chat`; later messages are `my_chat_message` for the member who has the chat (took it over
 * or got it by transfer) and `other_chat_message` for everyone else who may see it.
 */
export function messageAlertKind(input: { newChat: boolean; ownerId: string | null; memberId: string }): MessageAlertKind {
  if (input.newChat) return 'new_chat';
  return input.ownerId !== null && input.ownerId === input.memberId ? 'my_chat_message' : 'other_chat_message';
}
