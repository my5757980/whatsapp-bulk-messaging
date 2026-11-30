/**
 * Every screen of the platform with its layout pattern (feature 012, T008, data-model §3). The `screens`
 * project (screens.spec.ts) visits each one at the spec's widths.
 *
 * `ready` turns true when the screen's area has been redesigned (US1/US2 batches). Until then the screen
 * check reports a screen's problems as annotations instead of failing, so the list of what is left stays
 * visible in CI; the app shell (menu and top bar) is checked strictly on every screen from the start.
 */
export type Pattern = 'A' | 'L' | 'D' | 'F' | 'W' | 'P' | 'C' | 'H' | 'G' | 'X' | 'phone' | 'public';

export interface Screen {
  /** The route as written in the app (with [id] placeholders), or an absolute URL for API pages. */
  path: string;
  pattern: Pattern;
  area: string;
  ready: boolean;
  /** Detail routes: the list page to look on and a pattern for the first matching link. */
  from?: string;
  link?: RegExp;
  /** Turns the matched link (and its first capture) into the URL to check. */
  build?: (match: RegExpMatchArray) => string;
  /** Resolved by the spec itself. */
  special?: 'invite' | 'phone-chat';
  /** Visited signed out. */
  signedOut?: boolean;
}

const UUID = '([0-9a-f-]{36})';
const detail = (from: string, prefix: string, suffix = ''): Pick<Screen, 'from' | 'link' | 'build'> => ({
  from,
  link: new RegExp(`^${prefix}/${UUID}$`),
  build: (m) => `${prefix}/${m[1]}${suffix}`,
});

/** The spec's widths (SC-001) and the phone app's own range. */
export const WIDTHS = [320, 360, 390, 414, 768, 834, 1024, 1280, 1440, 1920, 2560] as const;
export const PHONE_WIDTHS = [320, 360, 390, 414, 768, 834] as const;
export const TOUCH_WIDTHS = [360, 768] as const;
export const AXE_WIDTHS = [390, 1280] as const;
export const SHOT_WIDTHS = [390, 1280, 1920] as const;

export const SCREENS: Screen[] = [
  // Home (US5)
  { path: '/', pattern: 'H', area: 'home', ready: true },
  // Sign-in and team
  { path: '/login', pattern: 'A', area: 'auth', ready: true, signedOut: true },
  { path: '/invite/[token]', pattern: 'A', area: 'auth', ready: true, special: 'invite', signedOut: true },
  { path: '/account/notifications', pattern: 'F', area: 'team', ready: true },
  { path: '/account/two-factor', pattern: 'F', area: 'team', ready: true },
  { path: '/settings/team', pattern: 'L', area: 'team', ready: true },
  { path: '/settings/security', pattern: 'F', area: 'team', ready: true },
  { path: '/settings/audit', pattern: 'L', area: 'team', ready: true },
  { path: '/settings/api-keys', pattern: 'L', area: 'team', ready: true },
  { path: '/settings/design', pattern: 'G', area: 'identity', ready: true },
  // Campaigns
  { path: '/campaigns', pattern: 'L', area: 'campaigns', ready: true },
  { path: '/campaigns/new', pattern: 'W', area: 'campaigns', ready: true },
  { path: '/campaigns/[id]', pattern: 'D', area: 'campaigns', ready: true, ...detail('/campaigns', '/campaigns') },
  { path: '/campaigns/[id]/report', pattern: 'D', area: 'campaigns', ready: true, ...detail('/campaigns', '/campaigns', '/report') },
  { path: '/campaigns/retries', pattern: 'L', area: 'campaigns', ready: true },
  { path: '/campaigns/api', pattern: 'L', area: 'campaigns', ready: true },
  { path: '/campaigns/api/[id]', pattern: 'D', area: 'campaigns', ready: true, ...detail('/campaigns/api', '/campaigns/api') },
  { path: '/campaigns/chat-links', pattern: 'L', area: 'campaigns', ready: true },
  { path: '/campaigns/chat-links/[id]', pattern: 'D', area: 'campaigns', ready: true, ...detail('/campaigns/chat-links', '/campaigns/chat-links') },
  { path: '/campaigns/chat-links/[id]/poster', pattern: 'X', area: 'campaigns', ready: true, ...detail('/campaigns/chat-links', '/campaigns/chat-links', '/poster') },
  { path: '/tools/whatsapp-link', pattern: 'P', area: 'campaigns', ready: true },
  // Contacts
  { path: '/contacts', pattern: 'L', area: 'contacts', ready: true },
  { path: '/contacts/[id]', pattern: 'D', area: 'contacts', ready: true, ...detail('/contacts', '/contacts') },
  { path: '/contacts/import', pattern: 'W', area: 'contacts', ready: true },
  { path: '/contacts/segments', pattern: 'L', area: 'contacts', ready: true },
  { path: '/contacts/segments/[id]', pattern: 'P', area: 'contacts', ready: true, ...detail('/contacts/segments', '/contacts/segments') },
  { path: '/settings/attributes', pattern: 'L', area: 'contacts', ready: true },
  { path: '/settings/global-attributes', pattern: 'L', area: 'contacts', ready: true },
  { path: '/settings/automatic-tags', pattern: 'L', area: 'contacts', ready: true },
  // Templates
  { path: '/templates', pattern: 'L', area: 'templates', ready: true },
  { path: '/templates/new', pattern: 'P', area: 'templates', ready: true },
  { path: '/templates/[id]', pattern: 'D', area: 'templates', ready: true, ...detail('/templates', '/templates') },
  { path: '/templates/samples', pattern: 'L', area: 'templates', ready: true },
  // Live chat
  { path: '/inbox', pattern: 'P', area: 'live-chat', ready: true },
  { path: '/inbox/team', pattern: 'D', area: 'live-chat', ready: true },
  { path: '/settings/saved-replies', pattern: 'L', area: 'live-chat', ready: true },
  { path: '/settings/media-library', pattern: 'L', area: 'live-chat', ready: true },
  { path: '/settings/live-chat', pattern: 'F', area: 'live-chat', ready: true },
  // Automation
  { path: '/flows', pattern: 'L', area: 'automation', ready: true },
  { path: '/flows/[id]', pattern: 'C', area: 'automation', ready: true, ...detail('/flows', '/flows') },
  { path: '/drips', pattern: 'L', area: 'automation', ready: true },
  { path: '/drips/[id]', pattern: 'D', area: 'automation', ready: true, ...detail('/drips', '/drips') },
  { path: '/automations', pattern: 'L', area: 'automation', ready: true },
  { path: '/automations/[id]', pattern: 'F', area: 'automation', ready: true, ...detail('/automations', '/automations') },
  { path: '/settings/keywords', pattern: 'L', area: 'automation', ready: true },
  // AI
  { path: '/ai-agents', pattern: 'L', area: 'ai', ready: true },
  { path: '/ai-agents/[id]', pattern: 'P', area: 'ai', ready: true, ...detail('/ai-agents', '/ai-agents') },
  { path: '/ai-usage', pattern: 'D', area: 'ai', ready: true },
  // Reports
  { path: '/reports', pattern: 'D', area: 'reports', ready: true },
  { path: '/api-messages', pattern: 'L', area: 'reports', ready: true },
  // Ads
  { path: '/ads', pattern: 'L', area: 'ads', ready: true },
  { path: '/ads/new', pattern: 'W', area: 'ads', ready: true },
  { path: '/ads/[id]', pattern: 'D', area: 'ads', ready: true, ...detail('/ads', '/ads') },
  { path: '/ads/connect', pattern: 'W', area: 'ads', ready: true },
  { path: '/ads/audiences', pattern: 'L', area: 'ads', ready: true },
  { path: '/ads/lead-forms', pattern: 'L', area: 'ads', ready: true },
  { path: '/ads/lead-forms/[id]', pattern: 'P', area: 'ads', ready: true, ...detail('/ads/lead-forms', '/ads/lead-forms') },
  // Commerce
  { path: '/payments', pattern: 'L', area: 'commerce', ready: true },
  { path: '/payments/[id]', pattern: 'D', area: 'commerce', ready: true, ...detail('/payments', '/payments') },
  { path: '/payments/gateway', pattern: 'F', area: 'commerce', ready: true },
  { path: '/payments/settings', pattern: 'F', area: 'commerce', ready: true },
  { path: '/catalog', pattern: 'P', area: 'commerce', ready: true },
  { path: '/forms', pattern: 'L', area: 'commerce', ready: true },
  { path: '/forms/[id]', pattern: 'P', area: 'commerce', ready: true, ...detail('/forms', '/forms') },
  { path: '/forms/[id]/answers', pattern: 'L', area: 'commerce', ready: true, ...detail('/forms', '/forms', '/answers') },
  // Integrations and channels
  { path: '/integrations/stores', pattern: 'L', area: 'integrations', ready: true },
  { path: '/integrations/stores/[id]', pattern: 'D', area: 'integrations', ready: true, ...detail('/integrations/stores', '/integrations/stores') },
  { path: '/settings/webhooks', pattern: 'L', area: 'integrations', ready: true },
  { path: '/settings/webhooks/[id]', pattern: 'D', area: 'integrations', ready: true, ...detail('/settings/webhooks', '/settings/webhooks') },
  { path: '/website-button', pattern: 'L', area: 'integrations', ready: true },
  { path: '/website-button/[id]', pattern: 'P', area: 'integrations', ready: true, ...detail('/website-button', '/website-button') },
  { path: '/settings/one-time-codes', pattern: 'F', area: 'integrations', ready: true },
  // Numbers
  { path: '/settings/numbers', pattern: 'L', area: 'numbers', ready: true },
  { path: '/numbers/connect', pattern: 'W', area: 'numbers', ready: true },
  {
    path: '/numbers/[id]/profile',
    pattern: 'F',
    area: 'numbers',
    ready: true,
    from: '/settings/numbers',
    link: new RegExp(`^/numbers/${UUID}/profile$`),
    build: (m) => `/numbers/${m[1]}/profile`,
  },
  { path: '/numbers/guides/[guide]', pattern: 'G', area: 'numbers', ready: true, from: '/settings/numbers', link: /^\/numbers\/guides\/([a-z0-9-]+)$/, build: (m) => m[0] },
  { path: '/settings/rate-card', pattern: 'L', area: 'numbers', ready: true },
  // The phone app (011): its own layouts, checked at phone and tablet widths.
  { path: '/m/chats', pattern: 'phone', area: 'phone', ready: true },
  { path: '/m/chats/[id]', pattern: 'phone', area: 'phone', ready: true, special: 'phone-chat' },
  { path: '/m/contacts', pattern: 'phone', area: 'phone', ready: true },
  { path: '/m/contacts/[id]', pattern: 'phone', area: 'phone', ready: true, from: '/contacts', link: new RegExp(`^/contacts/${UUID}$`), build: (m) => `/m/contacts/${m[1]}` },
  { path: '/m/contacts/import', pattern: 'phone', area: 'phone', ready: true },
  { path: '/m/results', pattern: 'phone', area: 'phone', ready: true },
  { path: '/m/broadcast', pattern: 'phone', area: 'phone', ready: true },
  { path: '/m/more', pattern: 'phone', area: 'phone', ready: true },
  { path: '/m/more/alerts', pattern: 'phone', area: 'phone', ready: true },
  { path: '/m/offline', pattern: 'phone', area: 'phone', ready: true },
  // Public pages served by the API (link pages for unknown, expired or limited links).
  { path: 'http://localhost:4000/l/screen-check-unknown', pattern: 'public', area: 'public', ready: true, signedOut: true },
];
