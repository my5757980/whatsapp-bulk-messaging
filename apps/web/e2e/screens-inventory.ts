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
  { path: '/', pattern: 'H', area: 'home', ready: false },
  // Sign-in and team
  { path: '/login', pattern: 'A', area: 'auth', ready: false, signedOut: true },
  { path: '/invite/[token]', pattern: 'A', area: 'auth', ready: false, special: 'invite', signedOut: true },
  { path: '/account/notifications', pattern: 'F', area: 'team', ready: false },
  { path: '/account/two-factor', pattern: 'F', area: 'team', ready: false },
  { path: '/settings/team', pattern: 'L', area: 'team', ready: false },
  { path: '/settings/security', pattern: 'F', area: 'team', ready: false },
  { path: '/settings/audit', pattern: 'L', area: 'team', ready: false },
  { path: '/settings/api-keys', pattern: 'L', area: 'team', ready: false },
  { path: '/settings/design', pattern: 'G', area: 'identity', ready: false },
  // Campaigns
  { path: '/campaigns', pattern: 'L', area: 'campaigns', ready: false },
  { path: '/campaigns/new', pattern: 'W', area: 'campaigns', ready: false },
  { path: '/campaigns/[id]', pattern: 'D', area: 'campaigns', ready: false, ...detail('/campaigns', '/campaigns') },
  { path: '/campaigns/[id]/report', pattern: 'D', area: 'campaigns', ready: false, ...detail('/campaigns', '/campaigns', '/report') },
  { path: '/campaigns/retries', pattern: 'L', area: 'campaigns', ready: false },
  { path: '/campaigns/api', pattern: 'L', area: 'campaigns', ready: false },
  { path: '/campaigns/api/[id]', pattern: 'D', area: 'campaigns', ready: false, ...detail('/campaigns/api', '/campaigns/api') },
  { path: '/campaigns/chat-links', pattern: 'L', area: 'campaigns', ready: false },
  { path: '/campaigns/chat-links/[id]', pattern: 'D', area: 'campaigns', ready: false, ...detail('/campaigns/chat-links', '/campaigns/chat-links') },
  { path: '/campaigns/chat-links/[id]/poster', pattern: 'X', area: 'campaigns', ready: false, ...detail('/campaigns/chat-links', '/campaigns/chat-links', '/poster') },
  { path: '/tools/whatsapp-link', pattern: 'P', area: 'campaigns', ready: false },
  // Contacts
  { path: '/contacts', pattern: 'L', area: 'contacts', ready: false },
  { path: '/contacts/[id]', pattern: 'D', area: 'contacts', ready: false, ...detail('/contacts', '/contacts') },
  { path: '/contacts/import', pattern: 'W', area: 'contacts', ready: false },
  { path: '/contacts/segments', pattern: 'L', area: 'contacts', ready: false },
  { path: '/contacts/segments/[id]', pattern: 'P', area: 'contacts', ready: false, ...detail('/contacts/segments', '/contacts/segments') },
  { path: '/settings/attributes', pattern: 'L', area: 'contacts', ready: false },
  { path: '/settings/global-attributes', pattern: 'L', area: 'contacts', ready: false },
  { path: '/settings/automatic-tags', pattern: 'L', area: 'contacts', ready: false },
  // Templates
  { path: '/templates', pattern: 'L', area: 'templates', ready: false },
  { path: '/templates/new', pattern: 'P', area: 'templates', ready: false },
  { path: '/templates/[id]', pattern: 'D', area: 'templates', ready: false, ...detail('/templates', '/templates') },
  { path: '/templates/samples', pattern: 'L', area: 'templates', ready: false },
  // Live chat
  { path: '/inbox', pattern: 'P', area: 'live-chat', ready: false },
  { path: '/inbox/team', pattern: 'D', area: 'live-chat', ready: false },
  { path: '/settings/saved-replies', pattern: 'L', area: 'live-chat', ready: false },
  { path: '/settings/media-library', pattern: 'L', area: 'live-chat', ready: false },
  { path: '/settings/live-chat', pattern: 'F', area: 'live-chat', ready: false },
  // Automation
  { path: '/flows', pattern: 'L', area: 'automation', ready: false },
  { path: '/flows/[id]', pattern: 'C', area: 'automation', ready: false, ...detail('/flows', '/flows') },
  { path: '/drips', pattern: 'L', area: 'automation', ready: false },
  { path: '/drips/[id]', pattern: 'D', area: 'automation', ready: false, ...detail('/drips', '/drips') },
  { path: '/automations', pattern: 'L', area: 'automation', ready: false },
  { path: '/automations/[id]', pattern: 'F', area: 'automation', ready: false, ...detail('/automations', '/automations') },
  { path: '/settings/keywords', pattern: 'L', area: 'automation', ready: false },
  // AI
  { path: '/ai-agents', pattern: 'L', area: 'ai', ready: false },
  { path: '/ai-agents/[id]', pattern: 'P', area: 'ai', ready: false, ...detail('/ai-agents', '/ai-agents') },
  { path: '/ai-usage', pattern: 'D', area: 'ai', ready: false },
  // Reports
  { path: '/reports', pattern: 'D', area: 'reports', ready: false },
  { path: '/api-messages', pattern: 'L', area: 'reports', ready: false },
  // Ads
  { path: '/ads', pattern: 'L', area: 'ads', ready: false },
  { path: '/ads/new', pattern: 'W', area: 'ads', ready: false },
  { path: '/ads/[id]', pattern: 'D', area: 'ads', ready: false, ...detail('/ads', '/ads') },
  { path: '/ads/connect', pattern: 'W', area: 'ads', ready: false },
  { path: '/ads/audiences', pattern: 'L', area: 'ads', ready: false },
  { path: '/ads/lead-forms', pattern: 'L', area: 'ads', ready: false },
  { path: '/ads/lead-forms/[id]', pattern: 'P', area: 'ads', ready: false, ...detail('/ads/lead-forms', '/ads/lead-forms') },
  // Commerce
  { path: '/payments', pattern: 'L', area: 'commerce', ready: false },
  { path: '/payments/[id]', pattern: 'D', area: 'commerce', ready: false, ...detail('/payments', '/payments') },
  { path: '/payments/gateway', pattern: 'F', area: 'commerce', ready: false },
  { path: '/payments/settings', pattern: 'F', area: 'commerce', ready: false },
  { path: '/catalog', pattern: 'P', area: 'commerce', ready: false },
  { path: '/forms', pattern: 'L', area: 'commerce', ready: false },
  { path: '/forms/[id]', pattern: 'P', area: 'commerce', ready: false, ...detail('/forms', '/forms') },
  { path: '/forms/[id]/answers', pattern: 'L', area: 'commerce', ready: false, ...detail('/forms', '/forms', '/answers') },
  // Integrations and channels
  { path: '/integrations/stores', pattern: 'L', area: 'integrations', ready: false },
  { path: '/integrations/stores/[id]', pattern: 'D', area: 'integrations', ready: false, ...detail('/integrations/stores', '/integrations/stores') },
  { path: '/settings/webhooks', pattern: 'L', area: 'integrations', ready: false },
  { path: '/settings/webhooks/[id]', pattern: 'D', area: 'integrations', ready: false, ...detail('/settings/webhooks', '/settings/webhooks') },
  { path: '/website-button', pattern: 'L', area: 'integrations', ready: false },
  { path: '/website-button/[id]', pattern: 'P', area: 'integrations', ready: false, ...detail('/website-button', '/website-button') },
  { path: '/settings/one-time-codes', pattern: 'F', area: 'integrations', ready: false },
  // Numbers
  { path: '/settings/numbers', pattern: 'L', area: 'numbers', ready: false },
  { path: '/numbers/connect', pattern: 'W', area: 'numbers', ready: false },
  {
    path: '/numbers/[id]/profile',
    pattern: 'F',
    area: 'numbers',
    ready: false,
    from: '/settings/numbers',
    link: new RegExp(`^/numbers/${UUID}/profile$`),
    build: (m) => `/numbers/${m[1]}/profile`,
  },
  { path: '/numbers/guides/[guide]', pattern: 'G', area: 'numbers', ready: false, from: '/settings/numbers', link: /^\/numbers\/guides\/([a-z0-9-]+)$/, build: (m) => m[0] },
  { path: '/settings/rate-card', pattern: 'L', area: 'numbers', ready: false },
  // The phone app (011): its own layouts, checked at phone and tablet widths.
  { path: '/m/chats', pattern: 'phone', area: 'phone', ready: false },
  { path: '/m/chats/[id]', pattern: 'phone', area: 'phone', ready: false, special: 'phone-chat' },
  { path: '/m/contacts', pattern: 'phone', area: 'phone', ready: false },
  { path: '/m/contacts/[id]', pattern: 'phone', area: 'phone', ready: false, from: '/contacts', link: new RegExp(`^/contacts/${UUID}$`), build: (m) => `/m/contacts/${m[1]}` },
  { path: '/m/contacts/import', pattern: 'phone', area: 'phone', ready: false },
  { path: '/m/results', pattern: 'phone', area: 'phone', ready: false },
  { path: '/m/broadcast', pattern: 'phone', area: 'phone', ready: false },
  { path: '/m/more', pattern: 'phone', area: 'phone', ready: false },
  { path: '/m/more/alerts', pattern: 'phone', area: 'phone', ready: false },
  { path: '/m/offline', pattern: 'phone', area: 'phone', ready: false },
  // Public pages served by the API (link pages for unknown, expired or limited links).
  { path: 'http://localhost:4000/l/screen-check-unknown', pattern: 'public', area: 'public', ready: false, signedOut: true },
];
