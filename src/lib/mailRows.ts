import { messageKey } from '@/lib/messageKey';
import type { MailMessageMetadata } from '@/types';

export interface MessageRef {
  id: string;
  folderId: string;
}

export interface MailRowLists {
  localEmails: MailMessageMetadata[];
  serverSearchResults: MailMessageMetadata[] | null;
}

export const refKey = (ref: MessageRef): string => messageKey(ref.folderId, ref.id);

export const refKeys = (refs: readonly MessageRef[]): Set<string> => new Set(refs.map(refKey));

export function visibleRows(lists: MailRowLists): MailMessageMetadata[] {
  return lists.serverSearchResults ?? lists.localEmails;
}

export function findRow(lists: MailRowLists, id: string | null | undefined, folderId?: string | null): MailMessageMetadata | undefined {
  if (!id) return undefined;
  const matches = (row: MailMessageMetadata) => row.id === id && (!folderId || row.folderId === folderId);
  return visibleRows(lists).find(matches) ?? lists.localEmails.find(matches);
}

export function rowsForRefs(lists: MailRowLists, refs: readonly MessageRef[]): MailMessageMetadata[] {
  const wanted = refKeys(refs);
  const found = new Map<string, MailMessageMetadata>();
  for (const row of [...visibleRows(lists), ...lists.localEmails]) {
    const key = refKey(row);
    if (wanted.has(key) && !found.has(key)) found.set(key, row);
  }
  return [...found.values()];
}

export function refsForIds(lists: MailRowLists, ids: readonly string[], fallbackFolderId: string): MessageRef[] {
  const wanted = new Set(ids);
  const refs: MessageRef[] = visibleRows(lists)
    .filter((row) => wanted.has(row.id))
    .map(({ id, folderId }) => ({ id, folderId }));
  const known = new Set(refs.map((ref) => ref.id));
  for (const id of wanted) {
    if (known.has(id)) continue;
    refs.push({ id, folderId: lists.localEmails.find((row) => row.id === id)?.folderId ?? fallbackFolderId });
  }
  return refs;
}

type RowChange = (row: MailMessageMetadata) => MailMessageMetadata;

export function changeRows(lists: MailRowLists, keys: ReadonlySet<string>, change: RowChange): MailRowLists {
  const apply = (rows: MailMessageMetadata[]) => rows.map((row) => (keys.has(refKey(row)) ? change(row) : row));
  return {
    localEmails: apply(lists.localEmails),
    serverSearchResults: lists.serverSearchResults && apply(lists.serverSearchResults),
  };
}

export function dropRows(lists: MailRowLists, keys: ReadonlySet<string>): MailRowLists {
  const keep = (rows: MailMessageMetadata[]) => rows.filter((row) => !keys.has(refKey(row)));
  return {
    localEmails: keep(lists.localEmails),
    serverSearchResults: lists.serverSearchResults && keep(lists.serverSearchResults),
  };
}
