import type { MailFolder, SpecialFolder } from '@/types';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

export type OfflineFolderScope = 'all' | 'default' | 'inbox_sent';

export interface OfflinePolicy {
  /** Keep mail on this device between sessions. */
  enabled: boolean;
  /** Account e-mail whose mail is kept; '' keeps every account. */
  account: string;
  folders: OfflineFolderScope;
  /** Days of mail to keep; 0 keeps everything. */
  days: number;
  attachments: boolean;
  backgroundSync: boolean;
}

export const OFFLINE_FOLDER_OPTIONS: readonly { value: OfflineFolderScope; label: string }[] = [
  { value: 'default', label: 'Inbox, Sent, Drafts and Archive' },
  { value: 'inbox_sent', label: 'Inbox and Sent only' },
  { value: 'all', label: 'All folders' },
];

export const OFFLINE_DAY_OPTIONS: readonly { value: number; label: string }[] = [
  { value: 7, label: '7 days' },
  { value: 14, label: '14 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
  { value: 180, label: '180 days' },
  { value: 365, label: '1 year' },
  { value: 0, label: 'All mail' },
];

const SCOPE_FOLDERS: Record<Exclude<OfflineFolderScope, 'all'>, readonly SpecialFolder[]> = {
  default: ['Inbox', 'Sent', 'Drafts', 'Archive'],
  inbox_sent: ['Inbox', 'Sent'],
};

/** Older builds stored 'default_and_favorites' and 'custom'; both map to the default set. */
export function normalizeFolderScope(value: string | undefined): OfflineFolderScope {
  return value === 'all' || value === 'inbox_sent' ? value : 'default';
}

export function normalizeOfflineDays(value: number | undefined): number {
  const days = Number(value);
  return OFFLINE_DAY_OPTIONS.some((o) => o.value === days) ? days : 30;
}

export function folderIsKept(folder: Pick<MailFolder, 'special'> | undefined, scope: OfflineFolderScope): boolean {
  if (scope === 'all') return true;
  return Boolean(folder && SCOPE_FOLDERS[scope].includes(folder.special));
}

/** Messages dated before this are dropped from the cache (null = keep all). */
export function retentionCutoff(days: number, now: number = Date.now()): number | null {
  return days > 0 ? now - days * 24 * 60 * 60 * 1000 : null;
}

export function currentOfflinePolicy(): OfflinePolicy {
  const s = useGeneralSettingsStore.getState();
  return {
    enabled: s.allowOfflineAccess !== false,
    account: s.offlineAccount || '',
    folders: normalizeFolderScope(s.offlineFoldersToSave),
    days: normalizeOfflineDays(s.offlineDaysToSave),
    attachments: s.offlineIncludeAttachments !== false,
    backgroundSync: s.offlineBackgroundSync !== false,
  };
}

/** Attachment bytes are cached only with offline access and "Include attachments" both on. */
export const attachmentCachingAllowed = (): boolean => {
  const policy = currentOfflinePolicy();
  return policy.enabled && policy.attachments;
};
