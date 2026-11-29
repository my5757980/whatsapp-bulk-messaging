import type { AlertPreferences, PhoneImportRequest, PhoneImportResult } from '@wbm/shared';
import { api } from '../api-client';

// Feature 011 (contracts/app-api.openapi.yaml and the changed 002 routes): the phone app's calls.

export type SummaryRange = 'today' | '7d';

export interface SummaryCounts {
  sent: number;
  delivered: number;
  read: number;
  replied: number;
  failed: number;
}

export interface AppSummary {
  range: SummaryRange;
  from: string;
  to: string;
  campaigns?: {
    running: number;
    scheduled: number;
    totals: SummaryCounts;
    items: Array<{ id: string; name: string; state: string; counts: SummaryCounts; canPause: boolean }>;
  };
  drips?: { items: Array<{ id: string; name: string; status: string; active: number; finished: number; left: number; canPause: boolean }> };
  ads?: {
    spendMinor: number;
    capMinor: number | null;
    currency: string;
    chats: number;
    leads: number;
    items: Array<{ id: string; name: string; status: string; chats: number; leads: number; canPause: boolean }>;
  };
  aiAgents?: { items: Array<{ id: string; name: string; status: string; conversations: number; answered: number; handedOver: number; canPause: boolean }> };
}

export interface NotificationPreferences extends AlertPreferences {
  soundEnabled: boolean;
}

export type PushPlatform = 'android' | 'ios' | 'desktop' | 'other';

export interface PushDevice {
  id: string;
  label: string | null;
  paused: boolean;
  kind: 'BROWSER' | 'APP';
  platform: PushPlatform | null;
  createdAt: string;
  lastSuccessAt: string | null;
}

export const appApi = {
  summary: (range: SummaryRange) => api<AppSummary>(`/app/summary?range=${range}`),
  phoneImport: (body: PhoneImportRequest) => api<PhoneImportResult>('/contacts/phone-import', { method: 'POST', json: body }),
  preferences: () => api<NotificationPreferences>('/me/notification-preferences'),
  savePreferences: (patch: Partial<NotificationPreferences>) => api<NotificationPreferences>('/me/notification-preferences', { method: 'PUT', json: patch }),
  devices: () => api<PushDevice[]>('/me/push-devices'),
};

const PLATFORM_LABELS: Record<PushPlatform, string> = { android: 'Android', ios: 'iPhone or iPad', desktop: 'Computer', other: 'Other device' };

/** "App · Android", "Browser · Computer" (FR-010). */
export function deviceDescription(device: Pick<PushDevice, 'kind' | 'platform'>): string {
  const kind = device.kind === 'APP' ? 'App' : 'Browser';
  return device.platform ? `${kind} · ${PLATFORM_LABELS[device.platform]}` : kind;
}
