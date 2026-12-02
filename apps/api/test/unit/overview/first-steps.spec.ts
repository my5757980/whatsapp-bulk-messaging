import { describe, expect, it } from 'vitest';
import { FirstStepsService } from '../../../src/modules/overview/first-steps.service.js';

// T073 (feature 012, US4, data-model §5): each first step goes from not done to done on its own data.

interface State {
  number?: boolean;
  template?: boolean;
  contact?: boolean;
  campaign?: boolean;
  apiMessage?: boolean;
  users?: number;
  invitation?: boolean;
  reply?: boolean;
}

function service(state: State): FirstStepsService {
  const row = (present?: boolean) => async () => (present ? { id: 'row' } : null);
  const prisma = {
    whatsAppNumber: { findFirst: row(state.number) },
    template: { findFirst: row(state.template) },
    contact: { findFirst: row(state.contact) },
    campaign: { findFirst: row(state.campaign) },
    message: { findFirst: row(state.apiMessage) },
    user: { count: async () => state.users ?? 1 },
    invitation: { findFirst: row(state.invitation) },
    chatMessage: { findFirst: row(state.reply) },
  };
  return new FirstStepsService(prisma as never);
}

const NONE = { numberConnected: false, templateApproved: false, contactsAdded: false, campaignSent: false, teamInvited: false, chatReplied: false, done: false };

describe('first steps', () => {
  it('a new company with one admin has done none of them', async () => {
    expect(await service({}).firstSteps()).toEqual(NONE);
  });

  it.each([
    ['numberConnected', { number: true }],
    ['templateApproved', { template: true }],
    ['contactsAdded', { contact: true }],
    ['campaignSent', { campaign: true }],
    ['campaignSent', { apiMessage: true }],
    ['teamInvited', { users: 2 }],
    ['teamInvited', { invitation: true }],
    ['chatReplied', { reply: true }],
  ] as Array<[keyof typeof NONE, State]>)('%s turns done on its own data (%o)', async (step, state) => {
    expect(await service(state).firstSteps()).toEqual({ ...NONE, [step]: true });
  });

  it('the guide is done only when all six are', async () => {
    const all: State = { number: true, template: true, contact: true, campaign: true, users: 3, reply: true };
    expect((await service(all).firstSteps()).done).toBe(true);
    expect((await service({ ...all, reply: false }).firstSteps()).done).toBe(false);
  });
});
