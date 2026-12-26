'use client';

import { useMemo } from 'react';
import { useMailStore } from '@/stores';
import { getRegisteredFolder } from '@/lib/folders';
import type { ExportSource } from '@/lib/export';
import { visibleRows } from '@/lib/mailRows';

export interface ExportSourceOption {
  id: 'folder' | 'selection' | 'search';
  label: string;
  hint: string;
  source: ExportSource | null;
}

/** What the command bar can export right now: the open folder, the selection and the search results. */
export function useExportSources(): ExportSourceOption[] {
  const selectedFolderId = useMailStore((s) => s.selectedFolderId);
  const selectedIds = useMailStore((s) => s.selectedIds);
  const localEmails = useMailStore((s) => s.localEmails);
  const searchQuery = useMailStore((s) => s.searchQuery);
  const searchResults = useMailStore((s) => s.serverSearchResults);

  return useMemo(() => {
    const folder = getRegisteredFolder(selectedFolderId);
    const ids = new Set(selectedIds);
    const selected = visibleRows({ localEmails, serverSearchResults: searchResults }).filter((m) => ids.has(m.id));
    const query = searchQuery.trim();
    const results = query && searchResults ? searchResults : [];

    return [
      {
        id: 'folder',
        label: folder ? `Folder “${folder.displayName}”` : 'Current folder',
        hint: folder ? `${folder.totalCount} messages` : 'No folder open',
        source: folder ? { kind: 'folder', folder } : null,
      },
      {
        id: 'selection',
        label: 'Selected messages',
        hint: selected.length ? `${selected.length} selected` : 'Nothing selected',
        source: selected.length ? { kind: 'messages', label: 'selection', messages: selected } : null,
      },
      {
        id: 'search',
        label: 'Search results',
        hint: results.length ? `${results.length} for “${query}”` : 'No active search',
        source: results.length ? { kind: 'messages', label: `search-${query}`, messages: results } : null,
      },
    ];
  }, [selectedFolderId, selectedIds, localEmails, searchQuery, searchResults]);
}
