// Feature 012 (T048, data-model §3): the layout pattern of each dashboard screen, set on <main> by the
// app shell, so every page root carries it from one list. The screen check (e2e/screens-inventory.ts)
// holds the expected value per route and compares.
//   L list · D detail · F form · W wizard · P panes · C canvas · H home · G guide · X print

export type LayoutPattern = 'A' | 'L' | 'D' | 'F' | 'W' | 'P' | 'C' | 'H' | 'G' | 'X';

const ID = '[^/]+';
const route = (path: string) => new RegExp(`^${path.replace(/\[id\]/g, ID)}$`);

/** First match wins, so more specific paths come first. */
export const ROUTE_PATTERNS: ReadonlyArray<readonly [RegExp, LayoutPattern]> = [
  [route('/'), 'H'],
  // Campaigns
  [route('/campaigns'), 'L'],
  [route('/campaigns/new'), 'W'],
  [route('/campaigns/retries'), 'L'],
  [route('/campaigns/api'), 'L'],
  [route('/campaigns/api/[id]'), 'D'],
  [route('/campaigns/chat-links'), 'L'],
  [route('/campaigns/chat-links/[id]/poster'), 'X'],
  [route('/campaigns/chat-links/[id]'), 'D'],
  [route('/campaigns/[id]/report'), 'D'],
  [route('/campaigns/[id]'), 'D'],
  [route('/tools/whatsapp-link'), 'P'],
  // Contacts
  [route('/contacts'), 'L'],
  [route('/contacts/import'), 'W'],
  [route('/contacts/segments'), 'L'],
  [route('/contacts/segments/[id]'), 'P'],
  [route('/contacts/[id]'), 'D'],
  // Templates
  [route('/templates'), 'L'],
  [route('/templates/new'), 'P'],
  [route('/templates/samples'), 'L'],
  [route('/templates/[id]'), 'D'],
  // Live chat
  [route('/inbox'), 'P'],
  [route('/inbox/team'), 'D'],
  // Automation
  [route('/flows'), 'L'],
  [route('/flows/[id]'), 'C'],
  [route('/drips'), 'L'],
  [route('/drips/[id]'), 'D'],
  [route('/automations'), 'L'],
  [route('/automations/[id]'), 'F'],
  // AI
  [route('/ai-agents'), 'L'],
  [route('/ai-agents/[id]'), 'P'],
  [route('/ai-usage'), 'D'],
  // Reports
  [route('/reports'), 'D'],
  [route('/api-messages'), 'L'],
  // Ads
  [route('/ads'), 'L'],
  [route('/ads/new'), 'W'],
  [route('/ads/connect'), 'W'],
  [route('/ads/audiences'), 'L'],
  [route('/ads/lead-forms'), 'L'],
  [route('/ads/lead-forms/[id]'), 'P'],
  [route('/ads/[id]'), 'D'],
  // Commerce
  [route('/payments'), 'L'],
  [route('/payments/gateway'), 'F'],
  [route('/payments/settings'), 'F'],
  [route('/payments/[id]'), 'D'],
  [route('/catalog'), 'P'],
  [route('/forms'), 'L'],
  [route('/forms/[id]/answers'), 'L'],
  [route('/forms/[id]'), 'P'],
  // Integrations and channels
  [route('/integrations/stores'), 'L'],
  [route('/integrations/stores/[id]'), 'D'],
  [route('/website-button'), 'L'],
  [route('/website-button/[id]'), 'P'],
  // Numbers
  [route('/numbers/connect'), 'W'],
  [route('/numbers/guides/[id]'), 'G'],
  [route('/numbers/[id]/profile'), 'F'],
  // Settings
  [route('/settings/numbers'), 'L'],
  [route('/settings/attributes'), 'L'],
  [route('/settings/automatic-tags'), 'L'],
  [route('/settings/global-attributes'), 'L'],
  [route('/settings/keywords'), 'L'],
  [route('/settings/rate-card'), 'L'],
  [route('/settings/team'), 'L'],
  [route('/settings/security'), 'F'],
  [route('/settings/live-chat'), 'F'],
  [route('/settings/saved-replies'), 'L'],
  [route('/settings/media-library'), 'L'],
  [route('/settings/api-keys'), 'L'],
  [route('/settings/one-time-codes'), 'F'],
  [route('/settings/webhooks'), 'L'],
  [route('/settings/webhooks/[id]'), 'D'],
  [route('/settings/audit'), 'L'],
  [route('/settings/design'), 'G'],
  // Account
  [route('/account/notifications'), 'F'],
  [route('/account/two-factor'), 'F'],
];

/** The layout pattern of a dashboard path, if it is a known screen. */
export function patternFor(pathname: string): LayoutPattern | undefined {
  return ROUTE_PATTERNS.find(([re]) => re.test(pathname))?.[1];
}
