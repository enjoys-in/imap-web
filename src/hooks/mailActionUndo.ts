import { useFolderStore, useMailStore, useToastStore } from '@/stores';
import { apiClient, emailsApi } from '@/lib/api';
import { invalidateFolderSync } from '@/lib/idb/mailCacheDb';
import { newestFirst } from '@/lib/mailSync';
import { refKey, refKeys } from '@/lib/mailRows';
import { messageKey } from '@/lib/messageKey';
import { getRegisteredFolder, toFolderPath } from '@/lib/folders';
import type { MailMessageMetadata } from '@/types';

/** Messages that were moved (or deleted into Trash) and can be moved back. */
export interface UndoableMove {
  /** The rows as they were before the move: original folderId and id. */
  rows: MailMessageMetadata[];
  /** Folder the rows were moved into. */
  target: string;
}

const UNDO_TOAST_MS = 8000;
const LOCATE_ATTEMPTS = 4;
const LOCATE_DELAY_MS = 750;
const SEARCH_LIMIT_CAP = 500;

let lastUndo: UndoableMove | null = null;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function identity(m: Pick<MailMessageMetadata, 'messageIdHeader' | 'subject' | 'date' | 'fromAddress'>): string {
  const header = m.messageIdHeader?.trim().replace(/^<|>$/g, '').toLowerCase();
  if (header) return `mid:${header}`;
  return `meta:${(m.subject || '').trim()}|${new Date(m.date).getTime()}|${(m.fromAddress || '').toLowerCase()}`;
}

/** The newest messages of a folder, by UID — moved messages always land there. */
async function newestInFolder(folderId: string, limit: number): Promise<MailMessageMetadata[]> {
  const data = await apiClient.post<{ result?: { emails?: MailMessageMetadata[] } }>('/search-emails', {
    query: { all: true },
    folder: toFolderPath(folderId) ?? folderId,
    limit,
  });
  return Array.isArray(data?.result?.emails) ? data.result.emails : [];
}

/** Maps each original row to the id it now has in `target` (UIDs change on MOVE). */
async function locateMoved(rows: MailMessageMetadata[], target: string): Promise<Map<MailMessageMetadata, string>> {
  const found = new Map<MailMessageMetadata, string>();
  const limit = Math.min(SEARCH_LIMIT_CAP, rows.length + 50);
  for (let attempt = 0; attempt < LOCATE_ATTEMPTS && found.size < rows.length; attempt++) {
    if (attempt > 0) await sleep(LOCATE_DELAY_MS);
    const pool = new Map<string, string[]>();
    for (const m of await newestInFolder(target, limit)) {
      const key = identity(m);
      pool.set(key, [...(pool.get(key) ?? []), m.id]);
    }
    const taken = new Set(found.values());
    for (const row of rows) {
      if (found.has(row)) continue;
      const id = pool.get(identity(row))?.find((candidate) => !taken.has(candidate));
      if (id) {
        found.set(row, id);
        taken.add(id);
      }
    }
  }
  return found;
}

function restoreLocally({ rows, target }: UndoableMove): void {
  const movedKeys = new Set(rows.map((m) => messageKey(target, m.id)));
  useMailStore.setState((state) => {
    const kept = state.localEmails.filter((m) => !movedKeys.has(messageKey(m.folderId, m.id)));
    const present = new Set(kept.map((m) => messageKey(m.folderId, m.id)));
    const missing = rows.filter((m) => !present.has(messageKey(m.folderId, m.id)));
    const results = state.serverSearchResults;
    const shown = refKeys(results ?? []);
    return {
      localEmails: [...kept, ...missing].sort(newestFirst),
      serverSearchResults: results && [...results, ...rows.filter((m) => !shown.has(refKey(m)))].sort(newestFirst),
      lastSnapshot: null,
    };
  });
}

/** Moves the messages back on the server, then refreshes the open folder. */
export async function undoMove(entry: UndoableMove): Promise<void> {
  if (lastUndo === entry) lastUndo = null;
  const toast = useToastStore.getState().addToast;
  restoreLocally(entry);

  const located = await locateMoved(entry.rows, entry.target);
  const bySource = new Map<string, string[]>();
  for (const [row, id] of located) bySource.set(row.folderId, [...(bySource.get(row.folderId) ?? []), id]);

  let restored = 0;
  for (const [source, ids] of bySource) {
    const result = await emailsApi.bulkMoveEmails(ids, source, entry.target);
    if (!result) continue;
    restored += ids.length;
    await useFolderStore.getState().applyServerCounts(result.folders, useMailStore.getState().selectedFolderId);
    await invalidateFolderSync(source);
  }
  await invalidateFolderSync(entry.target);
  const { selectedFolderId, refreshFolder } = useMailStore.getState();
  await refreshFolder(selectedFolderId);

  const missed = entry.rows.length - restored;
  if (missed === 0) {
    toast({ title: 'Undone', description: restored === 1 ? 'Message restored.' : `${restored} messages restored.`, type: 'success' });
  } else {
    const where = getRegisteredFolder(entry.target)?.displayName ?? 'the destination folder';
    toast({
      title: restored ? 'Partly undone' : 'Could not undo',
      description: `${missed} message${missed === 1 ? '' : 's'} could not be moved back; ${missed === 1 ? 'it is' : 'they are'} still in ${where}.`,
      type: 'warning',
    });
  }
}

/** Shows the result toast with an Undo button and remembers the move for the Undo command. */
export function offerUndo(entry: UndoableMove, title: string, description: string, type: 'success' | 'info' = 'success'): void {
  const rows = entry.rows.filter((m) => m.folderId !== entry.target);
  if (rows.length === 0) {
    useToastStore.getState().addToast({ title, description, type });
    return;
  }
  const undoable = { rows, target: entry.target };
  lastUndo = undoable;
  useToastStore.getState().addToast({
    title,
    description,
    type,
    duration: UNDO_TOAST_MS,
    actions: [{ label: 'Undo', variant: 'primary', onClick: () => void undoMove(undoable) }],
  });
}

/** Undo the most recent move/delete on the server. False when there is none. */
export function undoLastMove(): boolean {
  if (!lastUndo) return false;
  void undoMove(lastUndo);
  return true;
}
