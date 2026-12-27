import { messageKey } from '@/lib/messageKey';

/**
 * Read state this tab just changed. A folder listing the server built before
 * it stored the change would otherwise turn an opened message unread again.
 */
const pending = new Map<string, { isRead: boolean; expiry: number }>();

export const READ_GRACE_MS = 15_000;

export function holdRead(folderId: string, ids: readonly string[], isRead: boolean): void {
  for (const id of ids) pending.set(messageKey(folderId, id), { isRead, expiry: Infinity });
}

/** The server answered: keep the state for a short while, or drop it when it was refused. */
export function settleRead(folderId: string, ids: readonly string[], isRead: boolean, accepted: boolean, now = Date.now()): void {
  for (const id of ids) {
    const key = messageKey(folderId, id);
    // A newer change to the same message owns the entry now.
    if (pending.get(key)?.isRead !== isRead) continue;
    if (accepted) pending.set(key, { isRead, expiry: now + READ_GRACE_MS });
    else pending.delete(key);
  }
}

/** The server reported this message's flags: another client may have changed it since. */
export function confirmRead(folderId: string, id: string, isRead: boolean): void {
  const key = messageKey(folderId, id);
  const entry = pending.get(key);
  if (entry && entry.expiry !== Infinity && entry.isRead !== isRead) pending.delete(key);
}

export function withPendingReads<T extends { folderId: string; id: string; isRead: boolean }>(rows: T[], now = Date.now()): T[] {
  if (pending.size === 0) return rows;
  return rows.map((row) => {
    const key = messageKey(row.folderId, row.id);
    const entry = pending.get(key);
    if (!entry) return row;
    if (entry.expiry <= now) {
      pending.delete(key);
      return row;
    }
    return entry.isRead === row.isRead ? row : { ...row, isRead: entry.isRead };
  });
}
