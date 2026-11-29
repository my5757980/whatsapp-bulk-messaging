import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { WebhooksProcessor } from '../../src/modules/webhooks/webhooks.processor.js';
import { digits, seedNumber, seedTemplate, setDefaultCountry, uaePhone } from '../support/fixtures.js';
import { createTestContext, postSignedWebhook, signIn, webhook, type SignedInAgent, type TestContext } from '../support/test-context.js';
import { expectMatchesContract, type ContractFile } from './openapi-validator.js';

// Feature 011 contract cases (contracts/app-api.openapi.yaml and the changed 001/002 routes); each story
// adds its own: T031 (US3), T037 (US4), T044 (US5), T049 (US6), T056 (US7).
describe('Mobile app API (011) contract', () => {
  let ctx: TestContext;
  let agent: SignedInAgent;
  let admin: SignedInAgent;
  let number: { id: string; phoneNumberId: string; wabaId: string };
  let templateId: string;

  const check = async (file: ContractFile, method: string, route: string, res: { status: number; body: unknown }, expected: number) => {
    expect(res.status, JSON.stringify(res.body)).toBe(expected);
    await expectMatchesContract(file, method, route, res.status, res.body);
  };

  beforeAll(async () => {
    ctx = await createTestContext();
    [agent, admin] = await Promise.all([signIn(ctx, 'AGENT'), signIn(ctx, 'ADMIN')]);
    await setDefaultCountry(ctx, 'AE');
    number = await seedNumber(ctx);
    templateId = (await seedTemplate(ctx, number.wabaId)).id;
  });
  afterAll(async () => {
    await ctx.prisma.pushDevice.deleteMany({ where: { userId: agent.userId } });
    await ctx.close();
  });

  describe('US3 alerts', () => {
    it('the notification preferences with the alert kinds (002 inbox-api)', async () => {
      await check('inbox-api.openapi.yaml', 'get', '/me/notification-preferences', await agent.agent.get('/api/me/notification-preferences'), 200);
      const saved = await agent.agent.put('/api/me/notification-preferences').set('X-CSRF-Token', agent.csrf).send({ alertMention: false, hideMessageText: true });
      await check('inbox-api.openapi.yaml', 'put', '/me/notification-preferences', saved, 200);
    });

    it('push devices with their kind and platform (002 inbox-api)', async () => {
      const registered = await agent.agent
        .post('/api/me/push-devices')
        .set('X-CSRF-Token', agent.csrf)
        .send({ endpoint: `https://push.example.test/contract/${randomUUID()}`, keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQ', auth: 'tBHItJI5svbpez7KI4CCXg' }, kind: 'APP', platform: 'ios' });
      await check('inbox-api.openapi.yaml', 'post', '/me/push-devices', registered, 201);
      expect(registered.body).toMatchObject({ kind: 'APP', platform: 'ios' });
      await check('inbox-api.openapi.yaml', 'get', '/me/push-devices', await agent.agent.get('/api/me/push-devices'), 200);
    });
  });

  describe('US4 safe sends', () => {
    it('a text send with a clientId, and its repeat (002 inbox-api)', async () => {
      const phone = uaePhone();
      await ctx.app.get(WebhooksProcessor).process(await postSignedWebhook(ctx, webhook.inbound(number.phoneNumberId, phone.slice(1), 'Contract hello')));
      const chat = await ctx.prisma.conversation.findFirstOrThrow({ where: { contact: { phoneE164: phone } } });
      const body = { type: 'text', text: 'Contract reply', clientId: randomUUID() };
      const send = () => admin.agent.post(`/api/inbox/conversations/${chat.id}/messages`).set('X-CSRF-Token', admin.csrf).send(body);
      await check('inbox-api.openapi.yaml', 'post', '/inbox/conversations/{id}/messages', await send(), 202);
      await check('inbox-api.openapi.yaml', 'post', '/inbox/conversations/{id}/messages', await send(), 202);
    });
  });

  describe('US5 quick views', () => {
    it('GET /app/summary for an admin and an agent', async () => {
      await check('app-api.openapi.yaml', 'get', '/app/summary', await admin.agent.get('/api/app/summary?range=7d'), 200);
      await check('app-api.openapi.yaml', 'get', '/app/summary', await agent.agent.get('/api/app/summary'), 200);
    });
  });

  describe('US6 broadcasts from the app', () => {
    it('POST /campaigns and GET /campaigns/{id} with startedInApp (001 dashboard-api)', async () => {
      const created = await admin.agent
        .post('/api/campaigns')
        .set('X-CSRF-Token', admin.csrf)
        .send({ name: `Contract phone ${digits(6)}`, numberId: number.id, templateId, audienceType: 'ALL_OPTED_IN', startedInApp: true });
      await check('dashboard-api.openapi.yaml', 'post', '/campaigns', created, 201);
      expect(created.body.startedInApp).toBe(true);
      await check('dashboard-api.openapi.yaml', 'get', '/campaigns/{id}', await admin.agent.get(`/api/campaigns/${created.body.id}`), 200);
    });
  });

  describe('US7 phone contacts', () => {
    it('POST /contacts/phone-import as a dry run and as an import', async () => {
      const people = [{ name: 'Contract Person', phones: [uaePhone(), '+97142345678'] }];
      const send = (body: Record<string, unknown>) => admin.agent.post('/api/contacts/phone-import').set('X-CSRF-Token', admin.csrf).send(body);
      await check('app-api.openapi.yaml', 'post', '/contacts/phone-import', await send({ from: 'VCARD', consentConfirmed: false, dryRun: true, people }), 200);
      await check('app-api.openapi.yaml', 'post', '/contacts/phone-import', await send({ from: 'PICKER', consentConfirmed: true, people }), 200);
    });
  });
});
