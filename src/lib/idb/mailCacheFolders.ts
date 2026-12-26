import type { Account, MailFolder } from '@/types';
import { stripCachedAt, withDb, type FolderSyncState } from './mailCacheCore';

export async function getCachedFolders(accountId: string): Promise<MailFolder[]> {
  return withDb(async (db) => {
    const rows = await db.folders.where('accountId').equals(accountId).toArray();
    return rows.map(stripCachedAt) as MailFolder[];
  }, []);
}

export async function replaceCachedFolders(
  accountId: string,
  folders: MailFolder[]
): Promise<{ dropped: string[] }> {
  const now = Date.now();
  return withDb(
    (db) =>
      db.transaction('rw', db.folders, db.emails, db.folder_sync, async () => {
        const previous = await db.folders.where('accountId').equals(accountId).toArray();
        const incoming = new Map(folders.map((f) => [f.id, f]));

        const dropped: string[] = [];
        for (const old of previous) {
          const current = incoming.get(old.id);
          if (!current || old.uidValidity !== current.uidValidity) dropped.push(old.id);
        }
        for (const id of dropped) {
          await db.emails.where('folderId').equals(id).delete();
          await db.folder_sync.delete(id);
        }

        await db.folders.where('accountId').equals(accountId).delete();
        await db.folders.bulkPut(folders.map((f) => ({ ...f, cachedAt: now })));
        return { dropped };
      }),
    { dropped: [] as string[] }
  );
}

export async function updateCachedFolderCounts(
  changes: Array<Pick<MailFolder, 'id' | 'unreadCount' | 'totalCount' | 'lastSyncedAt'>>
): Promise<void> {
  if (changes.length === 0) return;
  const now = Date.now();
  await withDb(
    (db) =>
      db.transaction('rw', db.folders, async () => {
        for (const { id, unreadCount, totalCount, lastSyncedAt } of changes) {
          await db.folders.update(id, {
            unreadCount,
            totalCount,
            ...(lastSyncedAt ? { lastSyncedAt } : {}),
            cachedAt: now,
          });
        }
      }),
    undefined
  );
}

export async function getFolderSyncState(folderId: string): Promise<FolderSyncState | null> {
  return withDb(async (db) => (await db.folder_sync.get(folderId)) ?? null, null);
}

export async function getFolderSyncStates(accountId: string): Promise<FolderSyncState[]> {
  return withDb((db) => db.folder_sync.where('accountId').equals(accountId).toArray(), []);
}

export async function saveFolderSyncState(state: FolderSyncState): Promise<void> {
  await withDb((db) => db.folder_sync.put(state).then(() => undefined), undefined);
}

export async function shiftFolderSyncTotal(folderId: string, delta: number): Promise<void> {
  if (!folderId || !delta) return;
  await withDb(
    (db) =>
      db.folder_sync
        .where('folderId')
        .equals(folderId)
        .modify((state) => {
          state.totalCount = Math.max(0, (Number(state.totalCount) || 0) + delta);
        })
        .then(() => undefined),
    undefined
  );
}

export async function invalidateFolderSync(folderId: string): Promise<void> {
  if (!folderId) return;
  await withDb((db) => db.folder_sync.delete(folderId), undefined);
}

export async function getCachedAccounts(): Promise<Account[]> {
  return withDb(async (db) => (await db.accounts.toArray()).map(stripCachedAt) as Account[], []);
}

export async function replaceCachedAccounts(accounts: Account[]): Promise<void> {
  const now = Date.now();
  await withDb(
    (db) =>
      db.transaction('rw', db.accounts, async () => {
        await db.accounts.clear();
        await db.accounts.bulkPut(accounts.map((a) => ({ ...a, cachedAt: now })));
      }),
    undefined
  );
}
