'use client';

import { useShallow } from 'zustand/react/shallow';
import { useMailStore } from '@/stores';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';

export type MailListView = 'skeleton' | 'error' | 'empty' | 'rows';

export interface MailListLoadState {
  view: MailListView;
  /** Rows are on screen but a refresh or search is in flight. */
  isRefreshing: boolean;
  emptyReason: 'folder' | 'search' | 'filter' | 'tab';
  error: string | null;
  retry: () => void;
}

/**
 * What the message list should show: skeleton rows until the folder's first
 * load finishes, an error with retry, an empty state, or the rows themselves.
 */
export function useMailListLoadState(activeFolderId: string | undefined, visibleCount: number): MailListLoadState {
  const { isLoadingEmails, loadedFolderId, emailsError, isSearchingServer, searchQuery, filterTab } = useMailStore(
    useShallow((s) => ({
      isLoadingEmails: s.isLoadingEmails,
      loadedFolderId: s.loadedFolderId,
      emailsError: s.emailsError,
      isSearchingServer: s.isSearchingServer,
      searchQuery: s.searchQuery,
      filterTab: s.filterTab,
    }))
  );
  const fetchEmails = useMailStore((s) => s.fetchEmails);
  const inTab = useInboxWorkflowStore((s) => s.splitTab !== 'all');

  const isSearch = Boolean(searchQuery.trim());
  const folderLoaded = !activeFolderId || loadedFolderId === activeFolderId;
  const busy = isLoadingEmails || isSearchingServer;

  let view: MailListView = 'rows';
  if (visibleCount === 0) {
    if (busy || !folderLoaded) view = 'skeleton';
    else if (emailsError && !isSearch) view = 'error';
    else view = 'empty';
  }

  return {
    view,
    isRefreshing: busy && visibleCount > 0,
    emptyReason: isSearch ? 'search' : filterTab !== 'all' ? 'filter' : inTab ? 'tab' : 'folder',
    error: emailsError,
    retry: () => void fetchEmails(activeFolderId, undefined, { force: true }),
  };
}
