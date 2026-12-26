import { folderIsKept, retentionCutoff, type OfflinePolicy } from '@/lib/offline/offlinePolicy';
import { bodyKey, withDb, type CachedEmailMetadata, type CachedFolder } from './mailCacheCore';

/** Matches mailSync's PAGE_SIZE: the server pages folders 25 messages at a time. */
const PAGE_SIZE = 25;

export interface MailCacheStats {
  messages: number;
  bodies: number;
  folders: number;
}

export interface PruneResult {
  removedMessages: number;
  removedBodies: number;
}

export async function getMailCacheStats(): Promise<MailCacheStats> {
  return withDb(
    async (db) => ({
      messages: await db.emails.count(),
      bodies: await db.email_bodies.count(),
      folders: await db.folders.count(),
    }),
    { messages: 0, bodies: 0, folders: 0 }
  );
}

interface PruneScope {
  folders: Map<string, CachedFolder>;
  keepAccountId: string | null;
  cutoff: number | null;
  policy: OfflinePolicy;
  skipFolderId?: string;
}

function verdict(e: CachedEmailMetadata, scope: PruneScope): 'keep' | 'folder' | 'old' {
  if (e.folderId === scope.skipFolderId) return 'keep';
  const folder = scope.folders.get(e.folderId);
  const accountId = folder?.accountId || e.accountId;
  if (!folderIsKept(folder, scope.policy.folders)) return 'folder';
  if (scope.keepAccountId && accountId && accountId !== scope.keepAccountId) return 'folder';
  if (scope.cutoff !== null && Date.parse(e.date) < scope.cutoff) return 'old';
  return 'keep';
}

/**
 * Applies the offline retention rules to the mail cache: drops messages from
 * folders or accounts that are not kept offline, messages older than the
 * chosen number of days, and bodies whose message is gone. Folders that lost
 * old messages keep their newest pages and can load older ones again online.
 */
export async function pruneMailCache(policy: OfflinePolicy, skipFolderId?: string): Promise<PruneResult> {
  return withDb(
    (db) =>
      db.transaction('rw', [db.emails, db.email_bodies, db.folders, db.folder_sync, db.accounts], async () => {
        const folders = new Map((await db.folders.toArray()).map((f) => [f.id, f]));
        const account = policy.account.trim().toLowerCase();
        const accounts = account ? await db.accounts.toArray() : [];
        const keepAccountId = accounts.find((a) => a.email?.toLowerCase() === account)?.id ?? null;
        const scope: PruneScope = { folders, keepAccountId, cutoff: retentionCutoff(policy.days), policy, skipFolderId };

        const removed: [string, string][] = [];
        const kept = new Set<string>();
        const keptPerFolder = new Map<string, number>();
        const droppedFolders = new Set<string>();
        const trimmedFolders = new Set<string>();
        for (const e of await db.emails.toArray()) {
          const result = verdict(e, scope);
          if (result === 'keep') {
            kept.add(bodyKey(e.folderId, e.id));
            keptPerFolder.set(e.folderId, (keptPerFolder.get(e.folderId) ?? 0) + 1);
            continue;
          }
          removed.push([e.folderId, e.id]);
          (result === 'folder' ? droppedFolders : trimmedFolders).add(e.folderId);
        }
        await db.emails.bulkDelete(removed);

        for (const folderId of droppedFolders) await db.folder_sync.delete(folderId);
        for (const folderId of trimmedFolders) {
          if (droppedFolders.has(folderId)) continue;
          const remaining = keptPerFolder.get(folderId) ?? 0;
          await db.folder_sync.update(folderId, {
            pagesLoaded: Math.max(1, Math.floor(remaining / PAGE_SIZE)),
            hasMore: true,
          });
        }

        const bodyKeys = (await db.email_bodies.toCollection().primaryKeys()) as string[];
        const orphanBodies = bodyKeys.filter((key) => !kept.has(key));
        await db.email_bodies.bulkDelete(orphanBodies);
        return { removedMessages: removed.length, removedBodies: orphanBodies.length };
      }),
    { removedMessages: 0, removedBodies: 0 }
  );
}

/** Removes every stored message body (metadata stays for the running session). */
export async function clearCachedBodies(): Promise<number> {
  return withDb(async (db) => {
    const count = await db.email_bodies.count();
    await db.email_bodies.clear();
    return count;
  }, 0);
}
