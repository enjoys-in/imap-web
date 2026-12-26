import { IDB, type TableSchema } from '@enjoys/react-api/idb';
import type { Table } from 'dexie';
import type { Account, MailAttachment, MailFolder, MailMessageMetadata, MessageHeaders } from '@/types';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

export interface CachedEmailMetadata extends MailMessageMetadata {
  cachedAt: number;
}

export interface CachedEmailBody {
  key: string;
  id: string;
  folderId: string;
  bodyHtml?: string;
  bodyText?: string;
  attachments?: MailAttachment[];
  headers?: MessageHeaders;
  cachedAt: number;
}

export interface FolderSyncState {
  folderId: string;
  accountId: string;
  pagesLoaded: number;
  hasMore: boolean;
  totalCount: number;
  syncedAt: number;
}

export type CachedFolder = MailFolder & { cachedAt: number };
export type CachedAccount = Account & { cachedAt: number };

export type MailDbTables = {
  emails: Table<CachedEmailMetadata, [string, string]>;
  email_bodies: Table<CachedEmailBody, string>;
  folders: Table<CachedFolder, string>;
  accounts: Table<CachedAccount, string>;
  folder_sync: Table<FolderSyncState, string>;
};

export type MailDb = ReturnType<IDB<MailDbTables>['getRawDb']>;

// The compound primary key is outside the library's typed index strings.
const schema = {
  emails: '[folderId+id],id,folderId,accountId,threadId,cachedAt',
  email_bodies: 'key,cachedAt',
  folders: 'id,accountId',
  accounts: 'id',
  folder_sync: 'folderId,accountId',
} as unknown as TableSchema<MailDbTables>;

export const MAIL_DB_NAME = 'airsend-mail-cache-v3';
const LEGACY_DB_NAMES = ['airsend-mail-cache', 'airsend-mail-cache-v2'];
const TAB_LOCK = 'airsend-mail-cache-tab';

/** Settings → Offline → "Allow offline access": whether mail may outlive the session. */
export const offlineStorageAllowed = (): boolean => useGeneralSettingsStore.getState().allowOfflineAccess !== false;

function deleteDatabase(name: string): Promise<void> {
  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.deleteDatabase(name);
      request.onsuccess = request.onerror = request.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });
}

/** True when no other AirSend tab holds the cache open (Web Locks); false when unknown. */
async function isOnlyTab(): Promise<boolean> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  if (!locks) return false;
  return locks.request(TAB_LOCK, { mode: 'exclusive', ifAvailable: true }, async (lock) => lock !== null);
}

function holdTabLock(): void {
  void navigator.locks?.request(TAB_LOCK, { mode: 'shared' }, () => new Promise<void>(() => undefined));
}

async function openIdb(): Promise<IDB<MailDbTables> | null> {
  if (typeof window === 'undefined' || !window.indexedDB) return null;
  try {
    await Promise.all(LEGACY_DB_NAMES.map(deleteDatabase));
    // Offline access off: what the last session cached is wiped before this one starts.
    if (!offlineStorageAllowed() && (await isOnlyTab())) await deleteDatabase(MAIL_DB_NAME);
    holdTabLock();
    return new IDB<MailDbTables>(schema, MAIL_DB_NAME, 2);
  } catch (err) {
    console.warn('[IndexedDB] Initialization failed:', err);
    return null;
  }
}

let idbReady: Promise<IDB<MailDbTables> | null> | null = null;

export async function withDb<T>(run: (db: MailDb) => Promise<T>, fallback: T): Promise<T> {
  if (typeof window === 'undefined') return fallback;
  idbReady ??= openIdb();
  const idb = await idbReady;
  if (!idb) return fallback;
  try {
    return await run(idb.getRawDb());
  } catch (err) {
    console.warn('[IndexedDB] Operation failed:', err);
    return fallback;
  }
}

export function stripCachedAt<T extends { cachedAt: number }>(record: T): Omit<T, 'cachedAt'> {
  const copy: Partial<T> = { ...record };
  delete copy.cachedAt;
  return copy as Omit<T, 'cachedAt'>;
}

export const bodyKey = (folderId: string, id: string) => `${folderId}::${id}`;

export function toCachedRecords(emails: MailMessageMetadata[], folderId?: string): CachedEmailMetadata[] {
  const now = Date.now();
  return emails
    .filter((e) => e.id && (folderId || e.folderId))
    .map((e) => {
      const meta: Partial<MailMessageMetadata> & { bodyHtml?: string; bodyText?: string } = {
        ...e,
        ...(folderId ? { folderId } : {}),
      };
      delete meta.bodyHtml;
      delete meta.bodyText;
      return { ...(meta as MailMessageMetadata), cachedAt: now };
    });
}
