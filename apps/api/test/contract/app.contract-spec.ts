import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestContext, signIn, type SignedInAgent, type TestContext } from '../support/test-context.js';
import { expectMatchesContract, type ContractFile } from './openapi-validator.js';

// Feature 011 contract cases (contracts/app-api.openapi.yaml and the changed 001/002 routes); each story
// adds its own: T031 (US3), T037 (US4), T044 (US5), T049 (US6), T056 (US7).
describe('Mobile app API (011) contract', () => {
  let ctx: TestContext;
  let agent: SignedInAgent;

  const check = async (file: ContractFile, method: string, route: string, res: { status: number; body: unknown }, expected: number) => {
    expect(res.status, JSON.stringify(res.body)).toBe(expected);
    await expectMatchesContract(file, method, route, res.status, res.body);
  };

  beforeAll(async () => {
    ctx = await createTestContext();
    agent = await signIn(ctx, 'AGENT');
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
});
