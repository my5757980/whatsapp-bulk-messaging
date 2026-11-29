import { HttpStatus, Injectable } from '@nestjs/common';
import { v7 as uuidv7 } from 'uuid';
import { z } from 'zod';
import { AppError } from '../../../common/errors/app-error.js';
import { isUniqueViolation } from '../../../common/prisma/prisma-errors.js';
import { PrismaService } from '../../../common/prisma/prisma.service.js';
import { QueueRegistry } from '../../../common/queue/queue.module.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { chatTemplateSendJob, requestSendWorkerSync } from '../../sending/send-jobs.js';
import { assertConsent, assertTemplateApproved, assertTemplateParams, HEADER_MEDIA_ASSET_PARAM, refuse } from '../../sending/template-send-rules.js';
import { ConversationsService } from '../conversations/conversations.service.js';
import { ITEM_INCLUDE, toItemDto, type ChatItemDto } from '../conversations/conversation-views.js';
import type { Viewer } from '../conversations/visibility.js';
import { InboxPublisher } from '../realtime/inbox-publisher.js';
import { AiConversationsService } from '../../ai/turns/ai-conversations.service.js';
import { FlowSessionService } from '../../flows/engine/session.service.js';

/** POST /inbox/conversations/{id}/template (contracts/inbox-api.openapi.yaml). */
export const SendTemplateSchema = z.strictObject({
  templateId: z.uuid(),
  params: z.record(z.string(), z.string().max(1024)).default({}),
  headerMediaAssetId: z.uuid().optional(),
  // Feature 011 (R4): made by the phone per message, so a retry after a dropped connection is not sent twice.
  clientId: z.uuid().optional(),
});
export type SendTemplateInput = z.infer<typeof SendTemplateSchema>;

/**
 * Templates sent from a chat (T041, research R12): a `messages` row with origin INBOX, so cost,
 * consent checks, retries and reports work as in 001, plus a reference item in the timeline.
 * Works in Past chats too, where it restarts the conversation.
 */
@Injectable()
export class TemplateSendService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly conversations: ConversationsService,
    private readonly publisher: InboxPublisher,
    private readonly queues: QueueRegistry,
    private readonly flows: FlowSessionService,
    private readonly ai: AiConversationsService,
  ) {}

  async send(viewer: Viewer, conversationId: string, input: SendTemplateInput): Promise<ChatItemDto> {
    // Feature 011 (R4): a repeat of a send that already reached us answers that item and sends nothing.
    if (input.clientId) {
      const repeat = await this.sentWithClientId(viewer, conversationId, input.clientId);
      if (repeat) return repeat;
    }
    try {
      return await this.sendOnce(viewer, conversationId, input);
    } catch (error) {
      if (input.clientId && isUniqueViolation(error)) {
        const repeat = await this.sentWithClientId(viewer, conversationId, input.clientId);
        if (repeat) return repeat;
      }
      throw error;
    }
  }

  private async sentWithClientId(viewer: Viewer, conversationId: string, clientId: string): Promise<ChatItemDto | null> {
    await this.conversations.loadVisible(viewer, conversationId);
    const existing = await this.prisma.chatMessage.findFirst({ where: { conversationId, clientId }, include: ITEM_INCLUDE });
    return existing ? toItemDto(existing) : null;
  }

  private async sendOnce(viewer: Viewer, conversationId: string, input: SendTemplateInput): Promise<ChatItemDto> {
    const chat = await this.conversations.loadVisible(viewer, conversationId);
    if (!chat.contactId) throw refuse('VALIDATION_FAILED', 'This contact was deleted, so the chat cannot be answered');
    if (chat.number.connectionStatus !== 'CONNECTED' || !chat.number.sendingEnabled) {
      throw refuse('NUMBER_UNAVAILABLE', 'This WhatsApp number cannot send right now');
    }
    if (chat.state === 'INTERVENED' && chat.intervenedById !== viewer.id) {
      const owner = chat.intervenedBy?.name ?? 'Another member';
      throw new AppError(HttpStatus.CONFLICT, 'ALREADY_TAKEN', `${owner} has taken this chat`, [{ field: 'intervenedBy', issue: owner }]);
    }

    const [template, contact, number] = await Promise.all([
      this.prisma.template.findUnique({ where: { id: input.templateId } }),
      this.prisma.contact.findUniqueOrThrow({ where: { id: chat.contactId }, select: { phoneE164: true, countryCode: true, consentStatus: true } }),
      this.prisma.whatsAppNumber.findUniqueOrThrow({ where: { id: chat.numberId }, select: { wabaId: true } }),
    ]);
    if (!template || template.status === 'DELETED' || template.wabaId !== number.wabaId) {
      throw new AppError(HttpStatus.NOT_FOUND, 'TEMPLATE_NOT_FOUND', 'No such template for this chat’s WhatsApp number');
    }
    assertTemplateApproved(template);
    if (input.headerMediaAssetId) {
      const asset = await this.prisma.mediaAsset.findUnique({ where: { id: input.headerMediaAssetId }, select: { purpose: true } });
      if (!asset || asset.purpose !== 'LIBRARY') throw refuse('PARAMS_MISMATCH', 'Choose the header file from the media library', [{ field: 'headerMediaAssetId', issue: 'is not a library file' }]);
    }
    assertTemplateParams(template, input.params, Boolean(input.headerMediaAssetId), 'headerMediaAssetId');
    assertConsent(contact.consentStatus, template.category);
    // A template from a member stops the flow and the AI agent answering the chat (003/004 FR-026).
    await this.flows.stopForConversation(conversationId);
    await this.ai.endForConversation(conversationId, 'MEMBER_TOOK');

    // Sending takes the chat, like a reply (FR-020).
    if (chat.state !== 'INTERVENED') await this.conversations.take(viewer, chat);

    const now = new Date();
    const itemId = uuidv7();
    const resolvedParams = { ...input.params, ...(input.headerMediaAssetId ? { [HEADER_MEDIA_ASSET_PARAM]: input.headerMediaAssetId } : {}) };
    const message = await this.prisma.$transaction(async (tx) => {
      const created = await tx.message.create({
        data: {
          origin: 'INBOX',
          contactId: chat.contactId,
          phoneE164: contact.phoneE164,
          recipientCountry: contact.countryCode,
          numberId: chat.numberId,
          templateId: template.id,
          resolvedParams: resolvedParams as Prisma.InputJsonValue,
          status: 'QUEUED',
          queuedAt: now,
          sentByUserId: viewer.id,
        },
      });
      await tx.messageEvent.create({ data: { messageId: created.id, type: 'QUEUED', occurredAt: now, dedupeKey: `${created.id}:queued` } });
      await tx.chatMessage.create({
        data: {
          id: itemId,
          conversationId,
          kind: 'MESSAGE_REF',
          origin: 'MEMBER',
          contentType: 'TEMPLATE',
          messageId: created.id,
          sentByUserId: viewer.id,
          occurredAt: now,
          clientId: input.clientId ?? null,
        },
      });
      await tx.$executeRaw`
        UPDATE conversations
           SET last_activity_at = GREATEST(last_activity_at, ${now}),
               last_message_preview = ${`Template: ${template.name}`.slice(0, 120)},
               updated_at = now()
         WHERE id = ${conversationId}::uuid`;
      const opening = await tx.conversationOpening.findFirst({ where: { conversationId }, orderBy: { openedAt: 'desc' }, select: { id: true } });
      if (opening) {
        await tx.conversationOpening.updateMany({ where: { id: opening.id, firstHumanReplyAt: null }, data: { firstHumanReplyAt: now, firstResponderId: viewer.id } });
      }
      return created;
    });

    try {
      const job = chatTemplateSendJob(message.id);
      await this.queues.sendQueue(chat.numberId).add(job.name, job.data, job.opts);
      await requestSendWorkerSync(this.queues);
    } catch (error) {
      await this.prisma.message.update({ where: { id: message.id }, data: { status: 'FAILED', failureReason: 'queue_unavailable', failedAt: new Date() } });
      await this.publisher.itemCreated(itemId);
      throw error;
    }

    await this.publisher.itemCreated(itemId);
    await this.publisher.conversation(conversationId);
    return toItemDto(await this.prisma.chatMessage.findUniqueOrThrow({ where: { id: itemId }, include: ITEM_INCLUDE }));
  }
}
