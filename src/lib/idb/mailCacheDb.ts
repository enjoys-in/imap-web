import type { MailAttachment, MailMessageMetadata } from '@/types';
import {
  bodyKey,
  offlineStorageAllowed,
  stripCachedAt,
  toCachedRecords,
  withDb,
  type FolderSyncState,
} from './mailCacheCore';

export type { CachedEmailMetadata, CachedEmailBody, FolderSyncState, MailDbTables } from './mailCacheCore';
export * from './mailCacheFolders';

export async function saveCachedEmails(emails: MailMessageMetadata[]): Promise<void> {
  const records = toCachedRecords(emails);
  if (records.length === 0) return;
  await withDb((db) => db.emails.bulkPut(records).then(() => undefined), undefined);
}

export async function getCachedEmails(folderId?: string, accountId?: string): Promise<MailMessageMetadata[]> {
  return withDb(async (db) => {
    const rows = folderId
      ? await db.emails.where('folderId').equals(folderId).toArray()
      : await db.emails.toArray();
    return rows
      .filter((e) => !accountId || !e.accountId || e.accountId === accountId)
      .map(stripCachedAt) as MailMessageMetadata[];
  }, []);
}

export async function getCachedEmailById(id: string, folderId?: string): Promise<MailMessageMetadata | null> {
  return withDb(async (db) => {
    const matches = db.emails.where('id').equals(id);
    const record = await (folderId ? matches.filter((row) => row.folderId === folderId) : matches).first();
    return record ? (stripCachedAt(record) as MailMessageMetadata) : null;
  }, null);
}

export async function getCachedThread(threadId: string): Promise<MailMessageMetadata[]> {
  if (!threadId) return [];
  return withDb(async (db) => {
    const rows = await db.emails.where('threadId').equals(threadId).toArray();
    return rows.map(stripCachedAt) as MailMessageMetadata[];
  }, []);
}

/** Message bodies are only stored on the device while offline access is allowed. */
export async function saveCachedEmailBody(
  folderId: string,
  id: string,
  body: { bodyHtml?: string; bodyText?: string; attachments?: MailAttachment[] }
): Promise<void> {
  if (!offlineStorageAllowed()) return;
  await withDb(
    (db) =>
      db.email_bodies
        .put({ key: bodyKey(folderId, id), id, folderId, ...body, cachedAt: Date.now() })
        .then(() => undefined),
    undefined
  );
}

export async function getCachedEmailBody(
  folderId: string,
  id: string
): Promise<{ bodyHtml?: string; bodyText?: string; attachments?: MailAttachment[] } | null> {
  return withDb(async (db) => {
    const record = await db.email_bodies.get(bodyKey(folderId, id));
    if (!record) return null;
    return { bodyHtml: record.bodyHtml, bodyText: record.bodyText, attachments: record.attachments };
  }, null);
}

export async function replaceFolderEmails(
  folderId: string,
  emails: MailMessageMetadata[],
  state: FolderSyncState
): Promise<void> {
  const records = toCachedRecords(emails, folderId);
  await withDb(
    (db) =>
      db.transaction('rw', db.emails, db.folder_sync, async () => {
        await db.emails.where('folderId').equals(folderId).delete();
        await db.emails.bulkPut(records);
        await db.folder_sync.put(state);
      }),
    undefined
  );
}

export async function deleteCachedEmails(folderId: string, ids: string[]): Promise<void> {
  if (!folderId || ids.length === 0) return;
  await withDb((db) => db.emails.bulkDelete(ids.map((id) => [folderId, id] as [string, string])), undefined);
}

export async function patchCachedEmail(
  folderId: string,
  id: string,
  patch: Partial<MailMessageMetadata>
): Promise<void> {
  await withDb((db) => db.emails.update([folderId, id], patch).then(() => undefined), undefined);
}

export async function clearFolderCache(folderId: string): Promise<void> {
  if (!folderId) return;
  await withDb(
    (db) =>
      db.transaction('rw', db.emails, db.folder_sync, async () => {
        await db.emails.where('folderId').equals(folderId).delete();
        await db.folder_sync.delete(folderId);
      }),
    undefined
  );
}

export async function getCachedCount(): Promise<number> {
  return withDb((db) => db.emails.count(), 0);
}

export async function clearCachedEmails(): Promise<void> {
  await withDb(
    (db) =>
      db.transaction('rw', db.emails, db.email_bodies, db.folders, db.accounts, db.folder_sync, async () => {
        await Promise.all([
          db.emails.clear(),
          db.email_bodies.clear(),
          db.folders.clear(),
          db.accounts.clear(),
          db.folder_sync.clear(),
        ]);
      }),
    undefined
  );
}
