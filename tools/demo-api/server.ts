/**
 * Sample-data stand-in for the NestJS API on port 4000 (feature 012, T003, research R12).
 *
 * It lets the web app run without Postgres, Redis or MinIO: on PCs with too little memory for the full
 * stack (quickstart §1), and for the web-vitals check on the production build. It answers the screens of
 * the demo with sample data typed with the web app's own types, so it cannot drift silently; every
 * other request gets a 404, which the pages already handle. Sign in with any email and password.
 *
 * Development and CI only: it is never copied into the Docker images and holds no real data.
 * Run: npm run demo:api
 */
import { createServer, type ServerResponse } from 'node:http';
import { ALL_PERMISSIONS, type Permission, type Role } from '@wbm/shared';
import type {
  ChatItem,
  ChatItemPage,
  ContactProfile,
  ConversationDetail,
  ConversationList,
  ConversationSummary,
} from '../../apps/web/src/lib/inbox-types.js';
import type { AppSummary, SummaryCounts } from '../../apps/web/src/lib/app/api.js';
import type { Campaign, Contact, ContactDetail, Paged, StatusTotals, Tag, Template, WhatsAppNumber } from '../../apps/web/src/lib/types.js';

const PORT = Number(process.env.DEMO_API_PORT ?? 4000);
const now = Date.now();
const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();
const ahead = (minutes: number) => new Date(now + minutes * 60_000).toISOString();

/** The member shape of GET /auth/me (apps/web/src/lib/session.ts `Me`). */
interface DemoMe {
  id: string;
  email: string;
  name: string;
  role: Role;
  status: string;
  lastLoginAt: string | null;
  permissions: Permission[];
}

const me: DemoMe = {
  id: 'demo-admin',
  email: 'admin@company.test',
  name: 'Demo Admin',
  role: 'ADMIN',
  status: 'ACTIVE',
  lastLoginAt: ago(1),
  permissions: [...ALL_PERMISSIONS],
};
const number: WhatsAppNumber = {
  id: '0b6f1c2e-0000-4000-8000-000000000001',
  label: 'Sales',
  wabaId: 'DEMO_WABA',
  phoneNumberId: '100000000000001',
  displayPhoneNumber: '+971 4 555 0100',
  verifiedName: 'Demo Store',
  connectionStatus: 'CONNECTED',
  qualityRating: 'GREEN',
  messagingLimitTier: 'TIER_10K',
  throughputLevel: 'STANDARD',
  sendRatePerSecond: 20,
  sendingEnabled: true,
  lastSyncedAt: ago(30),
  lastError: null,
};

const templates: Template[] = [
  {
    id: 'tpl-1',
    wabaId: number.wabaId,
    metaTemplateId: '900000000000001',
    name: 'winter_sale',
    language: 'en',
    category: 'MARKETING',
    parameterFormat: 'POSITIONAL',
    status: 'APPROVED',
    rejectionReason: null,
    components: [{ type: 'BODY', text: 'Hi {{1}}! Our winter sale is on: up to 40% off this week. Reply to ask about any item.' }],
    variables: [{ key: '1', example: 'Ayesha' }],
    lastSyncedAt: ago(60),
    kind: 'STANDARD',
  },
  {
    id: 'tpl-2',
    wabaId: number.wabaId,
    metaTemplateId: '900000000000002',
    name: 'order_update',
    language: 'en',
    category: 'UTILITY',
    parameterFormat: 'POSITIONAL',
    status: 'APPROVED',
    rejectionReason: null,
    components: [{ type: 'BODY', text: 'Your order {{1}} is on its way and should arrive {{2}}.' }],
    variables: [
      { key: '1', example: '#1042' },
      { key: '2', example: 'tomorrow' },
    ],
    lastSyncedAt: ago(60),
    kind: 'STANDARD',
  },
];

const tags: Tag[] = ['vip', 'order', 'new', 'wholesale'].map((name, i) => ({ id: `tag-${i}`, name }) as Tag);

const people: Array<[string, string, string[]]> = [
  ['Ayesha Khan', '+971501234567', ['vip']],
  ['Omar Farooq', '+971552223344', ['order']],
  ['Sara Ahmed', '+971567778899', []],
  ['Bilal Raza', '+971509990011', ['new']],
  ['Fatima Noor', '+971521112233', ['vip', 'wholesale']],
  ['Hassan Ali', '+971543334455', []],
  ['Zainab Malik', '+971585556677', ['order']],
  ['Yusuf Siddiqui', '+971507778800', ['new']],
];
const contacts: Contact[] = people.map(([name, phone, t], i) => ({
  id: `5c0f7a10-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
  phone,
  countryCode: 'AE',
  name,
  tags: t,
  attributes: { city: i % 2 ? 'Sharjah' : 'Dubai' },
  consentStatus: 'OPTED_IN',
  consentSource: 'WHATSAPP',
  consentAt: ago(5000 + i * 300),
  leadSource: i % 3 ? 'IMPORT' : 'CTWA_AD',
  leadSourceLabel: i % 3 ? 'Imported list' : 'Click-to-WhatsApp ad',
  createdAt: ago(9000 + i * 600),
}));

const totals = (t: Partial<StatusTotals>): StatusTotals => ({
  pending: 0,
  queued: 0,
  sent: 0,
  delivered: 0,
  read: 0,
  failed: 0,
  skipped: 0,
  cancelled: 0,
  expired: 0,
  ...t,
});

function campaign(id: string, name: string, state: Campaign['state'], t: Partial<StatusTotals>, extra: Partial<Campaign> = {}): Campaign {
  return {
    id,
    name,
    numberId: number.id,
    templateId: 'tpl-1',
    audienceType: 'SEGMENT',
    segmentId: 'seg-1',
    variableMapping: {},
    headerMediaAssetId: null,
    state,
    scheduledAt: null,
    timezone: 'Asia/Dubai',
    pausedReason: null,
    pausedReasonText: null,
    launchedAt: ago(300),
    completedAt: null,
    cancelledAt: null,
    totals: totals(t),
    estimatedCostUsd: 12.4,
    templateName: 'winter_sale',
    numberLabel: number.label,
    createdByName: me.name,
    createdAt: ago(400),
    ...extra,
  };
}

const campaigns: Campaign[] = [
  campaign('c-1', 'Winter sale – VIP customers', 'COMPLETED', { sent: 120, delivered: 1150, read: 870, failed: 12 }, { completedAt: ago(200) }),
  campaign('c-2', 'New arrivals – December', 'RUNNING', { queued: 340, sent: 410, delivered: 520, read: 190, failed: 4 }),
  campaign('c-3', 'Weekend offer', 'SCHEDULED', { pending: 2300 }, { launchedAt: null, scheduledAt: ahead(1440) }),
  campaign('c-4', 'Order follow-up (from the phone)', 'COMPLETED', { delivered: 60, read: 51 }, { startedInApp: true, completedAt: ago(60) }),
  campaign('c-5', 'Eid greetings (draft)', 'DRAFT', {}, { launchedAt: null }),
];

function profile(name: string, phone: string, tags: string[]): ContactProfile {
  return {
    contactId: `ct-${phone.slice(-4)}`,
    name,
    phone,
    leadSource: 'Click-to-WhatsApp ad',
    firstMessageTag: null,
    consentStatus: 'OPTED_IN',
    consentSource: 'WHATSAPP',
    consentAt: ago(5000),
    attributes: { city: 'Dubai' },
    tags: tags.map((t, i) => ({ id: `tag-${i}`, name: t })),
    blocked: false,
  };
}

interface DemoChat {
  summary: ConversationSummary;
  profile: ContactProfile;
  preview: string;
  mins: number;
}

const chats: DemoChat[] = [
  { id: 'chat-1', name: 'Ayesha Khan', phone: '+971501234567', state: 'REQUESTING', preview: 'Is the blue dress available in size M?', unread: 2, mins: 2, tags: ['vip'] },
  { id: 'chat-2', name: 'Omar Farooq', phone: '+971552223344', state: 'INTERVENED', preview: 'Thank you, I will pay by card.', unread: 0, mins: 9, tags: ['order'] },
  { id: 'chat-3', name: 'Sara Ahmed', phone: '+971567778899', state: 'ACTIVE', preview: 'What are your opening hours on Friday?', unread: 1, mins: 25, tags: [] },
  { id: 'chat-4', name: 'Bilal Raza', phone: '+971509990011', state: 'ACTIVE', preview: 'Can you deliver to Sharjah?', unread: 0, mins: 70, tags: ['new'] },
].map((c) => ({
  summary: {
    id: c.id,
    contactId: `ct-${c.phone.slice(-4)}`,
    contactName: c.name,
    phone: c.phone,
    numberId: number.id,
    numberLabel: number.label,
    state: c.state as ConversationSummary['state'],
    intervenedBy: c.state === 'INTERVENED' ? { id: me.id, name: me.name } : null,
    inHistory: false,
    windowEndsAt: ahead(24 * 60 - c.mins),
    lastActivityAt: ago(c.mins),
    lastMessagePreview: c.preview,
    unread: c.unread,
    blocked: false,
    tags: c.tags,
  },
  profile: profile(c.name, c.phone, c.tags),
  preview: c.preview,
  mins: c.mins,
}));

function item(id: string, kind: ChatItem['kind'], origin: ChatItem['origin'], text: string | null, mins: number, extra: Partial<ChatItem> = {}): ChatItem {
  return {
    id,
    kind,
    origin,
    contentType: 'TEXT',
    text,
    payload: {},
    media: null,
    status: kind === 'INBOUND' ? null : 'READ',
    failureReason: null,
    sentBy: origin === 'MEMBER' ? { id: me.id, name: me.name } : null,
    template: null,
    campaign: null,
    occurredAt: ago(mins),
    ...extra,
  };
}

function timeline(chat: DemoChat): ChatItemPage {
  const first = (chat.summary.contactName ?? 'there').split(' ')[0];
  const id = chat.summary.id;
  const items: ChatItem[] = [
    item(`${id}-t`, 'MESSAGE_REF', 'CAMPAIGN', null, chat.mins + 60, {
      contentType: 'TEMPLATE',
      template: { name: 'winter_sale', language: 'en', renderedText: `Hi ${first}! Our winter sale is on: up to 40% off this week. Reply to ask about any item.` },
      campaign: { id: 'c-1', name: 'Winter sale – VIP customers' },
    }),
    item(`${id}-1`, 'INBOUND', 'CUSTOMER', 'Hello! I saw your message about the sale.', chat.mins + 8),
    item(`${id}-2`, 'SESSION_OUT', 'MEMBER', `Hi ${first}, welcome! How can we help you today?`, chat.mins + 6),
    item(`${id}-n`, 'NOTE', 'MEMBER', 'Regular customer, prefers delivery after 6 pm.', chat.mins + 5, { status: null }),
    item(`${id}-3`, 'INBOUND', 'CUSTOMER', chat.preview, chat.mins),
  ];
  return { items: items.reverse(), nextBefore: null };
}

function detail(chat: DemoChat): ConversationDetail {
  return {
    ...chat.summary,
    profile: chat.profile,
    lastActiveAt: ago(chat.mins),
    templateMessageCount: 1,
    sessionMessageCount: 3,
    unresolvedRequests: chat.summary.state === 'REQUESTING' ? 1 : 0,
    recentCampaigns: [{ campaignId: 'c-1', name: 'Winter sale – VIP customers', sentAt: ago(chat.mins + 60), status: 'READ' }],
    canReply: true,
    adChat: null,
  };
}

const counts: ConversationList['counts'] = { ACTIVE: 2, REQUESTING: 1, INTERVENED: 1, HISTORY: 14 };

const summaryCounts = (sent: number): SummaryCounts => ({
  sent,
  delivered: Math.round(sent * 0.94),
  read: Math.round(sent * 0.71),
  replied: Math.round(sent * 0.12),
  failed: Math.round(sent * 0.01),
});

function appSummary(range: AppSummary['range']): AppSummary {
  const scale = range === 'today' ? 1 : 6;
  return {
    range,
    from: ago(range === 'today' ? 600 : 7 * 1440).slice(0, 10),
    to: ago(0).slice(0, 10),
    campaigns: {
      running: 1,
      scheduled: 1,
      totals: summaryCounts(1300 * scale),
      items: campaigns.slice(0, 3).map((c) => ({
        id: c.id,
        name: c.name,
        state: c.state,
        counts: summaryCounts(c.totals.delivered + c.totals.sent),
        canPause: c.state === 'RUNNING',
      })),
    },
    drips: { items: [{ id: 'drip-1', name: 'Welcome series', status: 'ACTIVE', active: 84, finished: 230, left: 12, canPause: true }] },
  };
}

/**
 * GET /overview and /overview/first-steps (contracts/overview-api.openapi.yaml). The web types for these
 * arrive with the home page (US5); until then the shape follows the contract here.
 */
function overview(range: 'today' | '7d' | '30d') {
  const days = range === 'today' ? 1 : range === '7d' ? 7 : 30;
  const list = Array.from({ length: days }, (_, i) => ({
    day: new Date(now - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10),
    ...summaryCounts(900 + Math.round(450 * Math.sin(i / 2.3)) + (i % 3) * 120),
  }));
  const totals = list.reduce<SummaryCounts>(
    (t, d) => ({ sent: t.sent + d.sent, delivered: t.delivered + d.delivered, read: t.read + d.read, replied: t.replied + d.replied, failed: t.failed + d.failed }),
    { sent: 0, delivered: 0, read: 0, replied: 0, failed: 0 },
  );
  return {
    range,
    from: list[0]!.day,
    to: list[list.length - 1]!.day,
    timezone: 'Asia/Dubai',
    messages: { totals, days: list },
    chats: { open: counts.ACTIVE, waiting: counts.REQUESTING, taken: counts.INTERVENED },
    campaigns: { running: 1, scheduled: 1, totals },
    drips: { active: 2, enrolled: 84 * days, finished: 33 * days },
    ads: { active: 1, chats: 41 * days, spendMinor: 12_500 * days, currency: 'AED' },
    ai: { conversations: 60 * days, replies: 210 * days, handedOver: 7 * days },
    payments: { paidCount: 9 * days, paidMinor: 145_000 * days, currency: 'AED' },
    numbers: [{ id: number.id, label: number.label, tier: number.messagingLimitTier, quality: number.qualityRating }],
  };
}
const firstSteps = {
  numberConnected: true,
  templateApproved: true,
  contactsAdded: true,
  campaignSent: true,
  teamInvited: false,
  chatReplied: true,
  done: false,
};

function send(res: ServerResponse, status: number, body?: unknown, headers: Record<string, string | string[]> = {}): void {
  res.writeHead(status, { 'content-type': 'application/json', ...headers });
  res.end(body === undefined ? '' : JSON.stringify(body));
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname.replace(/^\/api/, '');
  const method = req.method ?? 'GET';
  const signedIn = /(^|;\s*)wbm_demo_session=1/.test(req.headers.cookie ?? '');

  if (path === '/health') return send(res, 200, { ok: true });
  if (method === 'POST' && path === '/auth/login') {
    return send(res, 200, me, { 'set-cookie': ['wbm_demo_session=1; Path=/; HttpOnly; SameSite=Lax', 'csrf=demo; Path=/; SameSite=Lax'] });
  }
  if (method === 'POST' && path === '/auth/logout') return send(res, 204, undefined, { 'set-cookie': ['wbm_demo_session=; Path=/; Max-Age=0'] });
  if (!signedIn) return send(res, 401, { code: 'UNAUTHENTICATED', message: 'Sign in first' });

  if (path === '/auth/me') return send(res, 200, me);
  if (path === '/me/2fa') return send(res, 200, { enabled: true, enabledAt: ago(10_000), required: false, recoveryCodesLeft: 10 });
  if (path === '/me/notification-preferences') {
    return send(res, 200, { soundEnabled: true, desktopEnabled: true, newChat: true, myChatMessage: true, otherChatMessage: true, waiting: true, assigned: true, mention: true, hideMessageText: false });
  }
  if (path === '/me/push-devices') return send(res, 200, []);
  if (path === '/notifications') return send(res, 200, []);
  if (path === '/inbox/unread') return send(res, 200, { total: 3 });
  if (path === '/inbox/numbers') return send(res, 200, [{ id: number.id, label: number.label, displayPhoneNumber: number.displayPhoneNumber }]);
  if (path === '/numbers') return send(res, 200, [number]);
  if (path === '/templates') return send(res, 200, templates);
  if (path === '/tags') return send(res, 200, tags);
  if (path === '/attributes') return send(res, 200, []);
  if (path === '/segments') return send(res, 200, { items: [] });
  if (path === '/app/summary') return send(res, 200, appSummary(url.searchParams.get('range') === '7d' ? '7d' : 'today'));
  if (path === '/overview') {
    const range = url.searchParams.get('range');
    return send(res, 200, overview(range === '7d' || range === '30d' ? range : 'today'));
  }
  if (path === '/overview/first-steps') return send(res, 200, firstSteps);
  if (path === '/contacts' && method === 'GET') {
    const q = (url.searchParams.get('q') ?? '').toLowerCase();
    const items = contacts.filter((c) => !q || `${c.name} ${c.phone}`.toLowerCase().includes(q));
    const page: Paged<Contact> = { items, page: { page: 1, pageSize: 30, total: items.length } };
    return send(res, 200, page);
  }
  const contactMatch = path.match(/^\/contacts\/([0-9a-f-]{36})$/);
  if (contactMatch) {
    const contact = contacts.find((c) => c.id === contactMatch[1]);
    if (!contact) return send(res, 404, { code: 'NOT_FOUND', message: 'Demo: no such contact' });
    const full: ContactDetail = {
      ...contact,
      consentHistory: [{ status: 'OPTED_IN', source: 'WHATSAPP', note: null, createdAt: contact.consentAt ?? contact.createdAt }],
    };
    return send(res, 200, full);
  }
  if (path === '/inbox/events') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' });
    res.write(': demo\n\n');
    const ping = setInterval(() => res.write(': ping\n\n'), 15_000);
    req.on('close', () => clearInterval(ping));
    return undefined;
  }
  if (path === '/campaigns' && method === 'GET') {
    const page: Paged<Campaign> = { items: campaigns, page: { page: 1, pageSize: 20, total: campaigns.length } };
    return send(res, 200, page);
  }
  if (path === '/inbox/conversations' && method === 'GET') {
    const state = url.searchParams.get('state');
    const matching = chats.map((c) => c.summary).filter((c) => !state || state === 'ALL' || c.state === state);
    const list: ConversationList = { items: matching.length ? matching : chats.map((c) => c.summary), nextCursor: null, counts };
    return send(res, 200, list);
  }
  const chatMatch = path.match(/^\/inbox\/conversations\/([^/]+)(\/[a-z-]+)?$/);
  if (chatMatch) {
    const chat = chats.find((c) => c.summary.id === chatMatch[1]);
    if (!chat) return send(res, 404, { code: 'NOT_FOUND', message: 'Demo: no such chat' });
    if (!chatMatch[2]) return send(res, 200, detail(chat));
    if (chatMatch[2] === '/items') return send(res, 200, timeline(chat));
    if (chatMatch[2] === '/read') return send(res, 204);
  }
  return send(res, 404, { code: 'NOT_FOUND', message: 'Demo: not part of the sample data' });
});

server.listen(PORT, () => console.log(`demo api with sample data on http://localhost:${PORT}`));
