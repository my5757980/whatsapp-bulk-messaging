import path from 'node:path';
import { fileURLToPath } from 'node:url';
import SwaggerParser from '@apidevtools/swagger-parser';
import { can, type Permission } from '@wbm/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { restoreNetwork, useNockLocalOnly } from '../support/fixtures.js';
import { createTestContext, signIn, type SignedInAgent, type TestContext } from '../support/test-context.js';

// T167, T097, 003 T086, 004 T108, 005 T064: every operation's `x-permission` in the dashboard (001),
// live chat (002), flows (003), AI (004) and campaign growth (005) contracts is enforced for each
// role (001 FR-007, 002 FR-041, 003 FR-038, 004 FR-045 and FR-049, 005 FR-037), with the 006
// integrations, 007 ads and 008 commerce contracts, and those of 009, 010 and 011 (the mobile app).
const SPECS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../specs');
const CONTRACTS = [
  path.join(SPECS, '001-whatsapp-bulk-messaging/contracts/dashboard-api.openapi.yaml'),
  path.join(SPECS, '002-team-inbox/contracts/inbox-api.openapi.yaml'),
  path.join(SPECS, '003-chatbot-flow-builder/contracts/flows-api.openapi.yaml'),
  path.join(SPECS, '004-ai-agent/contracts/ai-api.openapi.yaml'),
  path.join(SPECS, '005-campaign-growth/contracts/growth-api.openapi.yaml'),
  path.join(SPECS, '006-integrations-platform/contracts/integrations-api.openapi.yaml'),
  path.join(SPECS, '007-ads-manager/contracts/ads-api.openapi.yaml'),
  path.join(SPECS, '008-commerce-payments/contracts/commerce-api.openapi.yaml'),
  path.join(SPECS, '009-templates-growth/contracts/templates-growth-api.openapi.yaml'),
  path.join(SPECS, '010-contacts-settings-security/contracts/contacts-settings-api.openapi.yaml'),
  path.join(SPECS, '011-mobile-app/contracts/app-api.openapi.yaml'),
  path.join(SPECS, '012-responsive-redesign/contracts/overview-api.openapi.yaml'),
];
/**
 * The live event stream never ends, so a plain request would hang (inbox-realtime.int-spec.ts covers
 * it); the public tracked-link route is outside `/api` and has no session (growth-clicks covers it).
 */
const SKIP = new Set([
  'get /inbox/events',
  'get /l/{code}',
  // Feature 006: the store receivers and the chat link route are public; their own tests cover them.
  'post /integrations/shopify/{storeId}/webhooks',
  'post /integrations/woocommerce/{storeId}/webhooks',
  'get /l/c/{code}',
  // Feature 007: the website ad link is public; ads-website-ai covers it.
  'get /l/a/{code}',
  // Feature 008: the pay link and Stripe's notifications are public; pay-link and payments-lifecycle cover them.
  'get /l/p/{code}',
  'post /payments/stripe/webhook',
  // Feature 009: the website button script, config and image are public; chat-widgets covers them.
  'get /l/w/widget.js',
  'get /l/w/{key}/config.json',
  'get /l/w/{key}/image',
]);
const ROLES = ['ADMIN', 'MANAGER', 'AGENT'] as const;
/** Documented operations that are not implemented yet (none since US7). */
const NOT_YET = new Set<string>();
const DUMMY_ID = '0190a000-0000-7000-8000-000000000000';

interface Operation {
  method: string;
  route: string;
  permission: Permission;
}

describe('Role permissions on every endpoint', () => {
  let ctx: TestContext;
  const agents = {} as Record<(typeof ROLES)[number], SignedInAgent>;
  const operations: Operation[] = [];

  beforeAll(async () => {
    ctx = await createTestContext();
    useNockLocalOnly(); // e.g. template sync must not reach the internet
    for (const role of ROLES) agents[role] = await signIn(ctx, role);
    for (const contract of CONTRACTS) {
      const doc = (await SwaggerParser.parse(contract)) as unknown as { paths: Record<string, Record<string, { 'x-permission'?: Permission }>> };
      operations.push(
        ...Object.entries(doc.paths).flatMap(([route, ops]) =>
          Object.entries(ops)
            .filter(([method, op]) => op && typeof op === 'object' && op['x-permission'] && !NOT_YET.has(route) && !SKIP.has(`${method} ${route}`))
            .map(([method, op]) => ({ method, route, permission: op['x-permission'] as Permission })),
        ),
      );
    }
  });
  afterAll(async () => {
    restoreNetwork();
    await ctx.close();
  });

  it('covers the documented operations', () => {
    expect(operations.length).toBeGreaterThan(50);
    // Live chat operations are included (002 FR-041).
    expect(operations.some((op) => op.route === '/inbox/team-metrics')).toBe(true);
    // Flow builder operations too (003 T086).
    expect(operations.some((op) => op.route === '/flows/{id}/publish')).toBe(true);
    // And AI agents, usage and the team assistant (004 T108).
    expect(operations.some((op) => op.route === '/ai-agents/{id}/publish')).toBe(true);
    expect(operations.some((op) => op.route === '/ai-settings' && op.permission === 'ai.usage')).toBe(true);
    expect(operations.some((op) => op.route === '/assistant/actions/{id}/confirm')).toBe(true);
    // And campaign growth: tracked links, retries and drips (005 T064).
    expect(operations.some((op) => op.route === '/campaigns/{id}/tracked-links' && op.method === 'put')).toBe(true);
    expect(operations.some((op) => op.route === '/campaigns/{id}/retry-rounds/cancel')).toBe(true);
    expect(operations.some((op) => op.route === '/drips/{id}/activate' && op.permission === 'campaigns.launch')).toBe(true);
    expect(operations.some((op) => op.route === '/l/{code}')).toBe(false);
    // And integrations: webhooks, API campaigns, stores, chat links and the number wizard (006 T088).
    expect(operations.some((op) => op.route === '/webhook-endpoints' && op.method === 'post' && op.permission === 'integrations.manage')).toBe(true);
    expect(operations.some((op) => op.route === '/chat-links/{id}/contacts/export' && op.permission === 'data.export')).toBe(true);
    expect(operations.some((op) => op.route === '/number-wizard/sessions' && op.permission === 'numbers.manage')).toBe(true);
    expect(operations.some((op) => op.route.startsWith('/integrations/') || op.route === '/l/c/{code}')).toBe(false);
    // And ads: the connection, campaigns, results, audiences and lead forms (007 T070).
    expect(operations.some((op) => op.route === '/ads/connection' && op.method === 'post' && op.permission === 'integrations.manage')).toBe(true);
    expect(operations.some((op) => op.route === '/ads/campaigns/{id}/submit' && op.permission === 'campaigns.launch')).toBe(true);
    expect(operations.some((op) => op.route === '/ads/lead-forms/{id}/leads/export' && op.permission === 'data.export')).toBe(true);
    expect(operations.some((op) => op.route === '/l/a/{code}')).toBe(false);
    // And commerce: Stripe, payment requests, the catalog, chat orders and forms (008 T095).
    expect(operations.some((op) => op.route === '/payments/gateway' && op.method === 'put' && op.permission === 'integrations.manage')).toBe(true);
    expect(operations.some((op) => op.route === '/payments/export.csv' && op.permission === 'data.export')).toBe(true);
    expect(operations.some((op) => op.route === '/chat-orders/{id}/send-link' && op.permission === 'inbox.reply')).toBe(true);
    expect(operations.some((op) => op.route === '/forms/{id}/publish' && op.permission === 'forms.manage')).toBe(true);
    expect(operations.some((op) => op.route === '/l/p/{code}' || op.route === '/payments/stripe/webhook')).toBe(false);
    // And templates growth: samples, code settings, media checks, reports, website buttons and the generator (009 T094).
    expect(operations.some((op) => op.route === '/template-samples/{sampleId}/copy' && op.permission === 'templates.manage')).toBe(true);
    expect(operations.some((op) => op.route === '/otp/settings' && op.method === 'put' && op.permission === 'settings.manage')).toBe(true);
    expect(operations.some((op) => op.route === '/reports/team' && op.permission === 'reports.view')).toBe(true);
    expect(operations.some((op) => op.route === '/reports/consent.csv' && op.permission === 'data.export')).toBe(true);
    expect(operations.some((op) => op.route === '/chat-widgets/{id}/pause' && op.permission === 'campaigns.manage')).toBe(true);
    expect(operations.some((op) => op.route === '/tools/whatsapp-link' && op.permission === 'templates.view')).toBe(true);
    expect(operations.some((op) => op.route.startsWith('/l/w/'))).toBe(false);
    // And contacts, settings and security: segments, bulk tags, automations, 2FA and the business profile (010 T086).
    expect(operations.some((op) => op.route === '/segments' && op.method === 'post' && op.permission === 'campaigns.manage')).toBe(true);
    expect(operations.some((op) => op.route === '/contacts/export.csv' && op.permission === 'data.export')).toBe(true);
    expect(operations.some((op) => op.route === '/date-automations/{id}/switch' && op.permission === 'campaigns.launch')).toBe(true);
    expect(operations.some((op) => op.route === '/settings/security' && op.method === 'put' && op.permission === 'users.manage')).toBe(true);
    expect(operations.some((op) => op.route === '/numbers/{id}/business-profile' && op.method === 'put' && op.permission === 'numbers.manage')).toBe(true);
    // Self-service 2FA and the sign-in steps have no x-permission, so they are not role checked.
    expect(operations.some((op) => op.route.startsWith('/me/2fa') || op.route.startsWith('/auth/login'))).toBe(false);
    // And the mobile app: quick views and phone contact imports (011 T063).
    expect(operations.some((op) => op.route === '/app/summary' && op.method === 'get' && op.permission === 'campaigns.view')).toBe(true);
    expect(operations.some((op) => op.route === '/contacts/phone-import' && op.method === 'post' && op.permission === 'contacts.manage')).toBe(true);
    // And the home page: the setup guide is for admins; the figures themselves follow each role (012 T064).
    expect(operations.some((op) => op.route === '/overview/first-steps' && op.method === 'get' && op.permission === 'settings.manage')).toBe(true);
    expect(operations.some((op) => op.route === '/overview')).toBe(false);
  });

  it.each(ROLES)('%s gets 403 exactly where the role table says so', async (role) => {
    const who = agents[role];
    const mismatches: string[] = [];
    for (const op of operations) {
      // Every path parameter ({id}, {secretId}, {sourceId}, …) gets an id that matches nothing.
      const url = `/api${op.route.replace(/\{[^}]+\}/g, DUMMY_ID)}`;
      const method = op.method as 'get' | 'post' | 'put' | 'patch' | 'delete';
      let req = who.agent[method](url);
      if (method !== 'get') req = req.set('x-csrf-token', who.csrf).send({});
      const res = await req;
      const allowed = can(role, op.permission);
      if (allowed ? res.status === 403 : res.status !== 403) {
        mismatches.push(`${op.method.toUpperCase()} ${op.route} (${op.permission}) -> ${res.status}`);
      }
    }
    expect(mismatches).toEqual([]);
  });
});
