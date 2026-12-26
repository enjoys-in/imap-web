import { apiClient, type ApiRequestOptions } from '../client';
import type { InboxTabSettings } from '@/lib/inboxTabs';

interface InboxTabsResponse {
  success?: boolean;
  message?: string;
  result?: InboxTabSettings | null;
}

const PATH = '/settings/inbox-tabs';

function resultOf(response: InboxTabsResponse): InboxTabSettings | null {
  if (response?.success !== true) throw new Error(response?.message || 'The inbox tabs could not be synced.');
  return response.result ?? null;
}

export async function getInboxTabs(accountId: string): Promise<InboxTabSettings | null> {
  return resultOf(await apiClient.get<InboxTabsResponse>(PATH, { accountId }));
}

export async function putInboxTabs(settings: InboxTabSettings, options: ApiRequestOptions): Promise<void> {
  resultOf(await apiClient.put<InboxTabsResponse>(PATH, settings, options));
}
