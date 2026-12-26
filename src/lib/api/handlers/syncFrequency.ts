import { apiClient } from '../client';

export const SYNC_FREQUENCIES = [0, 1, 5, 15] as const;
export type SyncFrequency = (typeof SYNC_FREQUENCIES)[number];

interface SyncResponse {
  success?: boolean;
  message?: string;
  result?: { everyMinutes?: number } | null;
}

const PATH = '/settings/sync';

function frequencyOf(response: SyncResponse): SyncFrequency {
  const value = SYNC_FREQUENCIES.find((minutes) => minutes === response?.result?.everyMinutes);
  if (value === undefined) throw new Error(response?.message || 'The sync frequency could not be read.');
  return value;
}

export async function getSyncFrequency(accountId: string): Promise<SyncFrequency> {
  return frequencyOf(await apiClient.get<SyncResponse>(PATH, { accountId }));
}

export async function putSyncFrequency(accountId: string, everyMinutes: SyncFrequency): Promise<SyncFrequency> {
  return frequencyOf(await apiClient.put<SyncResponse>(PATH, { everyMinutes }, { accountId }));
}
