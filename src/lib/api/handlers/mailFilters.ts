import { apiClient, type ApiRequestOptions } from '../client';
import type { MailRule } from '@/lib/mailFilters/ruleTypes';
import type { JunkFilterSettings } from '@/stores/useJunkFilterStore';
import type { MutedThread } from '@/stores/useMutedThreadsStore';
import type { ScreenedSender } from '@/stores/useSenderScreenerStore';

/**
 * imap-api /settings/{rules,junk,screener,muted} and /settings/filters:
 * the mail filters stored per account and applied by the server to new
 * Inbox mail (MailFilterEngine), even with no AirSend tab open.
 */

export interface ServerJunkSettings extends JunkFilterSettings {
  /** People addresses, so "Trust my contacts" works on the server too. */
  trustedAddresses: string[];
}

export interface ServerScreenerSettings {
  enabled: boolean;
  queue: ScreenedSender[];
  decided: string[];
}

export interface ServerFilteringStatus {
  /** The server applies filters to new Inbox mail. */
  enabled: boolean;
  /** It also checks Inbox while no AirSend tab is open. */
  background: boolean;
  intervalMs: number;
}

/** Sections are null when the account never saved them. */
export interface ServerFilterSettings {
  serverFiltering: ServerFilteringStatus;
  rules: MailRule[] | null;
  junk: ServerJunkSettings | null;
  screener: ServerScreenerSettings | null;
  muted: MutedThread[] | null;
}

export type FilterSectionData = {
  rules: MailRule[];
  junk: ServerJunkSettings;
  screener: ServerScreenerSettings;
  muted: MutedThread[];
};

export type FilterSection = keyof FilterSectionData;

const unwrap = <T>(res: unknown): T | undefined => {
  if (res && typeof res === 'object' && 'result' in res) return (res as { result: T }).result;
  return res as T | undefined;
};

/** Null when the server has no filter support (older imap-api) or is unreachable. */
export async function getFilterSettings(): Promise<ServerFilterSettings | null> {
  try {
    const data = unwrap<ServerFilterSettings>(await apiClient.get<unknown>('/settings/filters'));
    return data && typeof data === 'object' && data.serverFiltering ? data : null;
  } catch {
    return null;
  }
}

export async function getFilterSection<S extends FilterSection>(section: S): Promise<FilterSectionData[S] | null> {
  try {
    return unwrap<FilterSectionData[S]>(await apiClient.get<unknown>(`/settings/${section}`)) ?? null;
  } catch {
    return null;
  }
}

export async function getRulesFor(token: string): Promise<MailRule[]> {
  const rules = unwrap<MailRule[]>(await apiClient.get<unknown>('/settings/rules', { token }));
  if (!Array.isArray(rules)) throw new Error('The rules could not be read.');
  return rules;
}

/** Replaces a section (the server merges the screener queue); returns what it stored. */
export async function putFilterSection<S extends FilterSection>(
  section: S,
  data: FilterSectionData[S],
  options?: ApiRequestOptions
): Promise<FilterSectionData[S] | null> {
  return unwrap<FilterSectionData[S]>(await apiClient.put<unknown>(`/settings/${section}`, data, options)) ?? null;
}
