import {
  displayStatus,
  type CampaignState,
  type ConsentStatus,
  type ConversationState,
  type MessageStatus,
  type PaymentDisplay,
  type TemplateStatus,
  type UserStatus,
} from '@wbm/shared';
import type { AdCampaignStatus, AdVersionStatus } from '../ads';
import type { AgentStatus } from '../ai';
import type { AutomationStatus } from '../automations';
import type { ChatOrderStatus } from '../catalog';
import type { FlowStatus } from '../flows';
import type { DripStatus, EnrolmentStatus, RetryRoundStatus } from '../growth';
import type { ApiCampaignStatus, CartStatus, CodStatus, DeliveryStatus, StoreStatus, WebhookEndpointStatus } from '../integrations';

/**
 * One status language for the whole platform (feature 012, FR-015, research R3): every status has one
 * tone and one label wherever it appears. Existing labels are kept where screens and tests read them.
 * `StatusBadge` is the only place that turns a tone into colours.
 */
export type Tone = 'success' | 'info' | 'progress' | 'warning' | 'danger' | 'neutral' | 'ai';

export interface StatusStyle {
  tone: Tone;
  label: string;
}

const s = (tone: Tone, label: string): StatusStyle => ({ tone, label });

const MESSAGE_TONE: Record<MessageStatus, Tone> = {
  PENDING: 'neutral',
  QUEUED: 'neutral',
  SENDING: 'progress',
  SENT: 'info',
  DELIVERED: 'progress',
  READ: 'success',
  FAILED: 'danger',
  SKIPPED: 'warning',
  CANCELLED: 'neutral',
  EXPIRED: 'warning',
};

const message = Object.fromEntries(
  (Object.keys(MESSAGE_TONE) as MessageStatus[]).map((status) => [status, s(MESSAGE_TONE[status], displayStatus(status))]),
) as Record<MessageStatus, StatusStyle>;

const campaign: Record<CampaignState, StatusStyle> = {
  DRAFT: s('neutral', 'Draft'),
  SCHEDULED: s('info', 'Scheduled'),
  RUNNING: s('progress', 'Running'),
  PAUSED: s('warning', 'Paused'),
  COMPLETED: s('success', 'Completed'),
  CANCELLED: s('neutral', 'Cancelled'),
};

const chat: Record<ConversationState | 'HISTORY', StatusStyle> = {
  ACTIVE: s('info', 'Open'),
  REQUESTING: s('warning', 'Waiting for agent'),
  INTERVENED: s('progress', 'Taken'),
  HISTORY: s('neutral', 'Past chat'),
};

const template: Record<TemplateStatus, StatusStyle> = {
  DRAFT: s('neutral', 'Draft'),
  PENDING: s('info', 'Pending'),
  APPROVED: s('success', 'Approved'),
  REJECTED: s('danger', 'Rejected'),
  PAUSED: s('warning', 'Paused'),
  DISABLED: s('danger', 'Disabled'),
  DELETED: s('neutral', 'Deleted'),
};

const quality: Record<'GREEN' | 'YELLOW' | 'RED' | 'UNKNOWN', StatusStyle> = {
  GREEN: s('success', 'High'),
  YELLOW: s('warning', 'Medium'),
  RED: s('danger', 'Low'),
  UNKNOWN: s('neutral', 'Unknown'),
};

const consent: Record<ConsentStatus, StatusStyle> = {
  OPTED_IN: s('success', 'Opted in'),
  OPTED_OUT: s('danger', 'Opted out'),
  UNKNOWN: s('neutral', 'Unknown'),
};

const user: Record<UserStatus, StatusStyle> = {
  INVITED: s('info', 'Invited'),
  ACTIVE: s('success', 'Active'),
  DEACTIVATED: s('neutral', 'Deactivated'),
};

const payment: Record<PaymentDisplay, StatusStyle> = {
  WAITING: s('info', 'Waiting'),
  FAILED_ATTEMPT: s('warning', 'Failed attempt'),
  PAID: s('success', 'Paid'),
  PAID_LATE: s('success', 'Paid late'),
  PARTLY_REFUNDED: s('warning', 'Partly refunded'),
  REFUNDED: s('neutral', 'Refunded'),
  EXPIRED: s('danger', 'Expired'),
  CANCELLED: s('neutral', 'Cancelled'),
  NOT_DELIVERED: s('danger', 'Not delivered'),
};

const drip: Record<DripStatus, StatusStyle> = {
  DRAFT: s('neutral', 'Draft'),
  ACTIVE: s('progress', 'Active'),
  PAUSED: s('warning', 'Paused'),
  ARCHIVED: s('neutral', 'Archived'),
};

const enrolment: Record<EnrolmentStatus, StatusStyle> = {
  ACTIVE: s('progress', 'Active'),
  FINISHED: s('success', 'Finished'),
  LEFT: s('neutral', 'Left'),
};

const retryRound: Record<RetryRoundStatus, StatusStyle> = {
  SCHEDULED: s('info', 'Scheduled'),
  RUNNING: s('progress', 'Running'),
  DONE: s('success', 'Done'),
  CANCELLED: s('neutral', 'Cancelled'),
  SKIPPED: s('warning', 'Skipped'),
};

const adCampaign: Record<AdCampaignStatus, StatusStyle> = {
  DRAFT: s('neutral', 'Draft'),
  SUBMITTING: s('info', 'Submitting'),
  IN_REVIEW: s('info', 'In review'),
  ACTIVE: s('success', 'Active'),
  PAUSED: s('warning', 'Paused'),
  REJECTED: s('danger', 'Rejected'),
  ENDED: s('neutral', 'Ended'),
  ERROR: s('danger', 'Error'),
};

const adVersion: Record<AdVersionStatus, StatusStyle> = {
  DRAFT: s('neutral', 'Draft'),
  IN_REVIEW: s('info', 'In review'),
  ACTIVE: s('success', 'Active'),
  PAUSED: s('warning', 'Paused'),
  REJECTED: s('danger', 'Rejected'),
  ENDED: s('neutral', 'Ended'),
};

const automation: Record<AutomationStatus, StatusStyle> = {
  ON: s('success', 'On'),
  OFF: s('neutral', 'Off'),
  PAUSED: s('warning', 'Paused'),
};

const flow: Record<FlowStatus, StatusStyle> = {
  DRAFT: s('neutral', 'Draft'),
  PUBLISHED: s('success', 'Published'),
  UNPUBLISHED: s('neutral', 'Unpublished'),
};

const agent: Record<AgentStatus, StatusStyle> = {
  DRAFT: s('neutral', 'Draft'),
  PUBLISHED: s('ai', 'Published'),
  UNPUBLISHED: s('neutral', 'Unpublished'),
};

const chatOrder: Record<ChatOrderStatus, StatusStyle> = {
  RECEIVED: s('info', 'Received'),
  LINK_SENT: s('progress', 'Payment link sent'),
  PAID: s('success', 'Paid'),
  EXPIRED: s('danger', 'Expired'),
  CANCELLED: s('neutral', 'Cancelled'),
  REFUNDED: s('neutral', 'Refunded'),
};

const webhook: Record<WebhookEndpointStatus, StatusStyle> = {
  ACTIVE: s('success', 'Active'),
  PAUSED: s('warning', 'Paused'),
  FAILING: s('danger', 'Failing'),
};

const delivery: Record<DeliveryStatus, StatusStyle> = {
  PENDING: s('info', 'Pending'),
  DELIVERED: s('success', 'Delivered'),
  FAILED: s('danger', 'Failed'),
  CANCELLED: s('neutral', 'Cancelled'),
};

const apiCampaign: Record<ApiCampaignStatus, StatusStyle> = {
  DRAFT: s('neutral', 'Draft'),
  LIVE: s('progress', 'Live'),
  PAUSED: s('warning', 'Paused'),
  STOPPED: s('neutral', 'Stopped'),
};

const store: Record<StoreStatus, StatusStyle> = {
  CONNECTED: s('success', 'Connected'),
  ERROR: s('danger', 'Error'),
  DISCONNECTED: s('neutral', 'Disconnected'),
};

const cod: Record<CodStatus, StatusStyle> = {
  NONE: s('neutral', 'None'),
  ASKED: s('info', 'Asked'),
  CONFIRMED: s('success', 'Confirmed'),
  CANCELLED: s('danger', 'Cancelled'),
  NO_ANSWER: s('warning', 'No answer'),
  CLOSED: s('neutral', 'Closed'),
};

const cart: Record<CartStatus, StatusStyle> = {
  OPEN: s('info', 'Open'),
  REMINDING: s('progress', 'Reminding'),
  RECOVERED: s('success', 'Recovered'),
  STOPPED: s('neutral', 'Stopped'),
  SKIPPED: s('warning', 'Skipped'),
  EXPIRED: s('neutral', 'Expired'),
};

export const STATUS = {
  message,
  campaign,
  chat,
  template,
  quality,
  consent,
  user,
  payment,
  drip,
  enrolment,
  retryRound,
  adCampaign,
  adVersion,
  automation,
  flow,
  agent,
  chatOrder,
  webhook,
  delivery,
  apiCampaign,
  store,
  cod,
  cart,
} as const;

export type StatusDomain = keyof typeof STATUS;

/** The tone and label of a value; unknown values (a status added later) fall back to a neutral, readable label. */
export function statusStyle(domain: StatusDomain, value: string): StatusStyle {
  const table = STATUS[domain] as Record<string, StatusStyle>;
  return table[value] ?? s('neutral', value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' '));
}

/** A flow's or an AI agent's status with the version customers meet: "Published · v3", "Draft", "Unpublished". */
export function publishedLabel(item: { status: string; publishedVersion?: { number: number } | null }): string {
  const word = item.status === 'PUBLISHED' ? 'Published' : item.status === 'UNPUBLISHED' ? 'Unpublished' : 'Draft';
  return item.status === 'PUBLISHED' && item.publishedVersion ? `${word} · v${item.publishedVersion.number}` : word;
}
