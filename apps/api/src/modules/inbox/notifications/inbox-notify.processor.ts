import { Injectable } from '@nestjs/common';
import { messageAlertKind, wantsAlert, type AlertKind, type AlertPreferences } from '@wbm/shared';
import { PrismaService } from '../../../common/prisma/prisma.service.js';
import { SUMMARY_INCLUDE } from '../conversations/conversation-views.js';
import { previewOf } from '../inbound/message-parser.js';
import type { InboxNotifyJobData } from '../inbox-queue.js';
import { ChatRoutingService } from '../routing/chat-routing.service.js';
import { alertPayload } from './alert-payload.js';
import { PushService } from './push.service.js';

export { PUSH_PREVIEW_MAX } from './alert-payload.js';

/** The other triggers and the alert kind each raises (feature 011, research R5). */
const EVENT_KIND: Record<Exclude<InboxNotifyJobData['kind'], 'message'>, AlertKind> = {
  requesting: 'waiting',
  transferred: 'assigned',
  mention: 'mention',
};

/**
 * Turns an `inbox` queue `notify` job into push alerts (002 T087, FR-037; feature 011 R5). A customer
 * message gives each member who may see the chat one alert: `new_chat` for the first message of a new
 * or reopened chat, else `my_chat_message` for the member who has the chat and `other_chat_message`
 * for the others. Waiting, transfers and mentions keep their recipients. Each member's switches
 * decide, and the text follows their role and "hide message text".
 */
@Injectable()
export class InboxNotifyProcessor {
  constructor(
    private readonly prisma: PrismaService,
    private readonly routing: ChatRoutingService,
    private readonly push: PushService,
  ) {}

  async process(data: InboxNotifyJobData): Promise<number> {
    if (!this.push.enabled) return 0;
    const chat = await this.prisma.conversation.findUnique({ where: { id: data.conversationId }, include: SUMMARY_INCLUDE });
    // Blocked contacts raise no alerts (FR-034).
    if (!chat || chat.contact?.blockedAt) return 0;
    const contact = { name: chat.contact?.name ?? null, phone: chat.contact?.phoneE164 ?? null };

    if (data.kind === 'message') {
      const item = await this.prisma.chatMessage.findUnique({ where: { id: data.itemId }, select: { contentType: true, text: true, payload: true } });
      if (!item) return 0;
      const preview = previewOf({ contentType: item.contentType, text: item.text, payload: (item.payload ?? {}) as Record<string, unknown> });
      const members = await this.routing.membersWhoMaySee(chat);
      const prefs = await this.preferences(members.map((m) => m.id));
      const recipients = members.flatMap((member) => {
        const kind = messageAlertKind({ newChat: data.newChat === true, ownerId: chat.intervenedById ?? null, memberId: member.id });
        return wantsAlert(prefs.get(member.id), kind) ? [{ ...member, kind }] : [];
      });
      return this.push.send(recipients, (r, device) =>
        alertPayload({ kind: r.kind, conversationId: chat.id, contact, role: r.role, deviceKind: device.kind, hideText: prefs.get(r.id)?.hideMessageText ?? false, preview }),
      );
    }

    const kind = EVENT_KIND[data.kind];
    const users = await this.prisma.user.findMany({ where: { id: { in: data.userIds }, status: 'ACTIVE' }, select: { id: true, role: true } });
    const prefs = await this.preferences(users.map((u) => u.id));
    const recipients = users.filter((u) => wantsAlert(prefs.get(u.id), kind));
    const byName = 'byName' in data ? data.byName : undefined;
    return this.push.send(recipients, (r, device) => alertPayload({ kind, conversationId: chat.id, contact, role: r.role, deviceKind: device.kind, byName }));
  }

  /** Saved preferences by member; members without a row get the defaults (every kind on). */
  private async preferences(userIds: string[]): Promise<Map<string, AlertPreferences>> {
    if (userIds.length === 0) return new Map();
    const rows = await this.prisma.notificationPreference.findMany({ where: { userId: { in: userIds } } });
    return new Map(rows.map((row) => [row.userId, row]));
  }
}
