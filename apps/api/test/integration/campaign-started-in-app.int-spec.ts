import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { digits, seedNumber, seedTemplate } from '../support/fixtures.js';
import { createTestContext, signIn, type SignedInAgent, type TestContext } from '../support/test-context.js';

// T048 (feature 011, US6, research R7): campaigns made in the phone wizard carry startedInApp; it is
// set on create only and changes no rule.
describe('Mobile app: campaigns started in the app (US6)', () => {
  let ctx: TestContext;
  let manager: SignedInAgent;
  let base: Record<string, unknown>;

  beforeAll(async () => {
    ctx = await createTestContext();
    manager = await signIn(ctx, 'MANAGER');
    const number = await seedNumber(ctx);
    const template = await seedTemplate(ctx, number.wabaId);
    base = { numberId: number.id, templateId: template.id, audienceType: 'ALL_OPTED_IN', variableMapping: { 'BODY.1': { source: 'field', key: 'name', fallback: 'there' } } };
  });
  afterAll(async () => ctx.close());

  const create = (body: Record<string, unknown>) => manager.agent.post('/api/campaigns').set('X-CSRF-Token', manager.csrf).send(body);

  it('stores the flag on create and returns it everywhere', async () => {
    const name = `Phone broadcast ${digits(6)}`;
    const created = await create({ ...base, name, startedInApp: true });
    expect(created.status, JSON.stringify(created.body)).toBe(201);
    expect(created.body.startedInApp).toBe(true);
    expect((await manager.agent.get(`/api/campaigns/${created.body.id}`)).body.startedInApp).toBe(true);
    const list = (await manager.agent.get('/api/campaigns?pageSize=100')).body as { items: Array<{ id: string; startedInApp: boolean }> };
    expect(list.items.find((c) => c.id === created.body.id)?.startedInApp).toBe(true);
  });

  it('defaults to false and is not changed later', async () => {
    const plain = await create({ ...base, name: `Computer broadcast ${digits(6)}` });
    expect(plain.status).toBe(201);
    expect(plain.body.startedInApp).toBe(false);
    const patched = await manager.agent.patch(`/api/campaigns/${plain.body.id}`).set('X-CSRF-Token', manager.csrf).send({ startedInApp: true, name: `Renamed ${digits(6)}` });
    expect(patched.status, JSON.stringify(patched.body)).toBe(200);
    expect(patched.body.startedInApp).toBe(false);
    expect((await create({ ...base, name: `Bad ${digits(6)}`, startedInApp: 'yes' })).status).toBe(422);
  });
});
