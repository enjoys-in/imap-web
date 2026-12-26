import { getRegisteredFolder, listRegisteredFolders } from '@/lib/folders';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import type { MailFolder, MailMessageMetadata } from '@/types';

/**
 * Which folders a search covers, from Settings > Search: all folders or the
 * current one, and whether Deleted Items (Trash) is included.
 */

/** Keeps a server search to a sensible number of parallel folder requests. */
const MAX_SEARCH_FOLDERS = 30;

export interface SearchScopePrefs {
  searchScope: 'all_folders' | 'current_folder';
  includeDeletedInSearch: boolean;
}

export function getSearchScopePrefs(): SearchScopePrefs {
  const { searchScope, includeDeletedInSearch } = useGeneralSettingsStore.getState();
  return { searchScope, includeDeletedInSearch };
}

const isTrash = (folder?: Pick<MailFolder, 'special'> | null): boolean => folder?.special === 'Trash';

/** Folder ids to search on the server. */
export function resolveSearchFolders(
  currentFolderId: string,
  accountId: string,
  prefs: SearchScopePrefs = getSearchScopePrefs()
): string[] {
  if (prefs.searchScope === 'current_folder') return currentFolderId ? [currentFolderId] : [];
  const folders = listRegisteredFolders(accountId || undefined)
    .filter((f) => prefs.includeDeletedInSearch || !isTrash(f))
    .sort((a, b) => a.sortRank - b.sortRank)
    .slice(0, MAX_SEARCH_FOLDERS)
    .map((f) => f.id);
  return folders.length ? folders : currentFolderId ? [currentFolderId] : [];
}

/** Whether a loaded message belongs in local (as-you-type) search results. */
export function inLocalSearchScope(
  email: Pick<MailMessageMetadata, 'folderId'>,
  currentFolderId: string | undefined,
  prefs: SearchScopePrefs
): boolean {
  if (prefs.searchScope === 'current_folder') return !currentFolderId || email.folderId === currentFolderId;
  return prefs.includeDeletedInSearch || !isTrash(getRegisteredFolder(email.folderId));
}

/** Results from several folders, newest first, without duplicates. */
export function mergeSearchResults(lists: MailMessageMetadata[][]): MailMessageMetadata[] {
  const seen = new Set<string>();
  const out: MailMessageMetadata[] = [];
  for (const email of lists.flat()) {
    const key = `${email.folderId}:${email.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(email);
  }
  return out.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}
