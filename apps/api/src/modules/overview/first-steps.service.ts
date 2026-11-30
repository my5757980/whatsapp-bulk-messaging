import { Injectable } from '@nestjs/common';
import type { FirstSteps } from '@wbm/shared';
import { PrismaService } from '../../common/prisma/prisma.service.js';

/**
 * The home page's setup guide (feature 012, US4, data-model §5): which first steps the company has done,
 * read from what already exists. Each step stays done once done; nothing is stored for the guide itself.
 */
@Injectable()
export class FirstStepsService {
  constructor(private readonly prisma: PrismaService) {}

  async firstSteps(): Promise<FirstSteps> {
    const exists = (row: unknown) => row !== null;
    const [number, template, contact, campaign, apiMessage, users, invitation, reply] = await Promise.all([
      this.prisma.whatsAppNumber.findFirst({ where: { connectionStatus: 'CONNECTED' }, select: { id: true } }),
      this.prisma.template.findFirst({ where: { status: 'APPROVED' }, select: { id: true } }),
      this.prisma.contact.findFirst({ select: { id: true } }),
      this.prisma.campaign.findFirst({ where: { launchedAt: { not: null } }, select: { id: true } }),
      // ...or a message sent through the API (data-model §5).
      this.prisma.message.findFirst({ where: { origin: 'API' }, select: { id: true } }),
      this.prisma.user.count(),
      this.prisma.invitation.findFirst({ select: { id: true } }),
      // A member's own reply in live chat (not a campaign, a flow or the AI agent).
      this.prisma.chatMessage.findFirst({ where: { kind: 'SESSION_OUT', origin: 'MEMBER' }, select: { id: true } }),
    ]);
    const steps = {
      numberConnected: exists(number),
      templateApproved: exists(template),
      contactsAdded: exists(contact),
      campaignSent: exists(campaign) || exists(apiMessage),
      teamInvited: users > 1 || exists(invitation),
      chatReplied: exists(reply),
    };
    return { ...steps, done: Object.values(steps).every(Boolean) };
  }
}
