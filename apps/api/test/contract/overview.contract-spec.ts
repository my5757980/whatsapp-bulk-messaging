import { can } from '@wbm/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { seedNumber, setDefaultCountry } from '../support/fixtures.js';
import { createTestContext, signIn, type SignedInAgent, type TestContext } from '../support/test-context.js';
import { expectMatchesContract } from './openapi-validator.js';

// T064 (feature 012, US5, contracts/overview-api.openapi.yaml): the home page's figures and setup guide.
describe('Overview API (012) contract', () => {
  let ctx: TestContext;
  let admin: SignedInAgent;
  let agent: SignedInAgent;

  const check = async (route: string, res: { status: number; body: unknown }, expected: number) => {
    expect(res.status, JSON.stringify(res.body)).toBe(expected);
    await expectMatchesContract('overview-api.openapi.yaml', 'get', route, res.status, res.body);
  };

  beforeAll(async () => {
    ctx = await createTestContext();
    [admin, agent] = await Promise.all([signIn(ctx, 'ADMIN'), signIn(ctx, 'AGENT')]);
    await setDefaultCountry(ctx, 'AE');
    await seedNumber(ctx);
  });
  afterAll(async () => {
    await ctx.close();
  });

  it.each(['today', '7d', '30d'])('GET /overview?range=%s', async (range) => {
    const res = await admin.agent.get(`/api/overview?range=${range}`);
    await check('/overview', res, 200);
    expect(res.body.range).toBe(range);
    const days = { today: 1, '7d': 7, '30d': 30 }[range]!;
    expect(res.body.messages.days).toHaveLength(days);
  });

  it('the last 7 days without a range, and 422 for a range it does not know', async () => {
    const plain = await admin.agent.get('/api/overview');
    await check('/overview', plain, 200);
    expect(plain.body.range).toBe('7d');
    await check('/overview', await admin.agent.get('/api/overview?range=90d'), 422);
  });

  it('an agent gets only the sections of the role', async () => {
    const res = await agent.agent.get('/api/overview');
    await check('/overview', res, 200);
    const sections: Array<[string, Parameters<typeof can>[1]]> = [
      ['messages', 'reports.view'],
      ['chats', 'inbox.view'],
      ['campaigns', 'campaigns.view'],
      ['payments', 'payments.view'],
      ['numbers', 'numbers.view'],
    ];
    for (const [section, permission] of sections) expect(section in res.body, section).toBe(can('AGENT', permission));
  });

  it('GET /overview/first-steps for admins, 403 for others', async () => {
    const res = await admin.agent.get('/api/overview/first-steps');
    await check('/overview/first-steps', res, 200);
    expect(res.body.numberConnected).toBe(true);
    const other = await agent.agent.get('/api/overview/first-steps');
    if (!can('AGENT', 'settings.manage')) await check('/overview/first-steps', other, 403);
  });
});
