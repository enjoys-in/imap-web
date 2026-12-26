import { apiClient } from '../client';
import { getCalendarBaseUrl, getJmapAccountId } from './calendar';

/** CalDev REST endpoints behind Calendar settings: mail delivery, app passwords, ICS subscriptions. */

const api = (path: string) => `${getCalendarBaseUrl()}${path}`;
const resultOf = <T>(res: unknown): T => ((res as { result?: T })?.result ?? res) as T;

// ── Mail delivery (GET/PUT /api/calendars/:id/mail-delivery) ──

export type MailDeliveryMode = 'auto' | 'smtp' | 'relay' | 'system';

export interface MailDeliveryOption {
  mode: MailDeliveryMode;
  label: string;
  available: boolean;
  from_email?: string;
  status?: 'active' | 'failing' | 'disabled';
}

export interface MailDeliverySettings {
  mode: MailDeliveryMode;
  /** How the next email goes out, or '' when it would not be sent (see `reason`). */
  route: '' | 'smtp' | 'relay' | 'system';
  reason?: string;
  options: MailDeliveryOption[];
}

export async function getMailDelivery(calendarId: string): Promise<MailDeliverySettings> {
  return resultOf(await apiClient.get(api(`/api/calendars/${encodeURIComponent(calendarId)}/mail-delivery`)));
}

export async function setMailDelivery(calendarId: string, mode: MailDeliveryMode): Promise<MailDeliverySettings> {
  return resultOf(await apiClient.put(api(`/api/calendars/${encodeURIComponent(calendarId)}/mail-delivery`), { mode }));
}

// ── App passwords (/api/app-passwords/) ──

export interface AppPassword {
  id: string;
  label: string;
  scopes: string[];
  created_at: string;
  last_used_at: string | null;
  /** Only in the response that generated it. */
  password?: string;
}

export async function listAppPasswords(): Promise<AppPassword[]> {
  const list = resultOf<AppPassword[]>(await apiClient.get(api('/api/app-passwords/')));
  return Array.isArray(list) ? list : [];
}

export async function createAppPassword(label: string): Promise<AppPassword> {
  return resultOf(await apiClient.post(api('/api/app-passwords/'), { label: label.trim() }));
}

export async function revokeAppPassword(id: string): Promise<void> {
  await apiClient.delete(api(`/api/app-passwords/${encodeURIComponent(id)}`));
}

// ── ICS subscriptions (/api/subscriptions/) ──

export interface CalendarSubscription {
  id: string;
  calendar_id: string;
  source_type: string;
  source_url: string;
  display_name: string;
  color: string;
  is_enabled: boolean;
  sync_interval: number;
  last_synced_at: string | null;
  last_error: string;
  error_count: number;
  events_count: number;
}

export interface NewSubscriptionInput {
  source_url: string;
  display_name?: string;
  color?: string;
  sync_interval?: number;
}

function subscriptionOf(res: unknown): CalendarSubscription {
  const body = resultOf<{ subscription?: CalendarSubscription }>(res);
  return (body?.subscription ?? body) as CalendarSubscription;
}

export async function listSubscriptions(): Promise<CalendarSubscription[]> {
  const body = resultOf<{ subscriptions?: CalendarSubscription[] }>(await apiClient.get(api('/api/subscriptions/')));
  return Array.isArray(body?.subscriptions) ? body.subscriptions : [];
}

export async function createSubscription(input: NewSubscriptionInput): Promise<CalendarSubscription> {
  return subscriptionOf(await apiClient.post(api('/api/subscriptions/'), { ...input, source_type: 'ics_url' }));
}

export async function syncSubscription(id: string): Promise<CalendarSubscription> {
  return subscriptionOf(await apiClient.post(api(`/api/subscriptions/${encodeURIComponent(id)}/sync`)));
}

/** `deleteCalendar` also removes the read-only calendar and its imported events. */
export async function deleteSubscription(id: string, deleteCalendar = true): Promise<void> {
  const query = deleteCalendar ? '?delete_calendar=true' : '';
  await apiClient.delete(api(`/api/subscriptions/${encodeURIComponent(id)}${query}`));
}

// ── CalDAV / CardDAV connection details ──

export interface DavConnectionInfo {
  serverUrl: string;
  principalUrl: string;
  calendarsUrl: string;
  contactsUrl: string;
}

/** The JMAP account id is "{tenant}:{user}", the same pair the /dav/ paths use. */
export async function getDavConnectionInfo(): Promise<DavConnectionInfo> {
  const [tenant, user] = (await getJmapAccountId()).split(':');
  const base = getCalendarBaseUrl();
  const known = Boolean(tenant && user && tenant !== '0');
  const principalUrl = known ? `${base}/dav/${tenant}/${user}/` : `${base}/dav/`;
  return {
    serverUrl: base,
    principalUrl,
    calendarsUrl: `${principalUrl}calendars/`,
    contactsUrl: `${principalUrl}addressbooks/`,
  };
}
