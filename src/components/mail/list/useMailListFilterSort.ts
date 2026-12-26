'use client';

import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useMailStore } from '@/stores';
import { parseEmailSearchQuery, matchesEmailFilter } from '@/lib/searchParser';
import { classifyEmail } from '@/lib/mailClassifier';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { inLocalSearchScope } from '@/lib/search/searchScope';
import { useServerSortedEmails } from './useServerSortedEmails';

export function useMailListFilterSort(activeFolderId?: string) {
  const localEmails = useMailStore((s) => s.localEmails);
  const serverSearchResults = useMailStore((s) => s.serverSearchResults);
  const serverSearchQuery = useMailStore((s) => s.serverSearchQuery);
  const searchQuery = useMailStore((s) => s.searchQuery);
  const filterTab = useMailStore((s) => s.filterTab);
  const sortField = useMailStore((s) => s.sortField);
  const sortDirection = useMailStore((s) => s.sortDirection);
  const splitTab = useInboxWorkflowStore((s) => s.splitTab);
  const senderOverrides = useInboxWorkflowStore((s) => s.senderOverrides);
  // Non-date sorts come from the server so they cover the whole folder.
  const serverSorted = useServerSortedEmails(activeFolderId, sortField, sortDirection);
  const scopePrefs = useGeneralSettingsStore(
    useShallow((s) => ({ searchScope: s.searchScope, includeDeletedInSearch: s.includeDeletedInSearch }))
  );

  const filteredEmails = useMemo(() => {
    const useServerOrder = serverSearchResults === null && serverSorted !== null && !searchQuery.trim();
    const list = serverSearchResults !== null ? serverSearchResults : useServerOrder ? serverSorted : localEmails;
    const filter = parseEmailSearchQuery(searchQuery);

    const isSearching = Boolean(searchQuery.trim());
    const serverAnswered = serverSearchResults !== null && serverSearchQuery === searchQuery.trim();
    const filtered = list.filter((e) => {
      if (!serverSearchResults) {
        // While typing, loaded messages are filtered locally within the Settings > Search scope.
        const inScope = isSearching
          ? inLocalSearchScope(e, activeFolderId, scopePrefs)
          : !activeFolderId || e.folderId === activeFolderId;
        if (!inScope) return false;
      }
      if (splitTab !== 'all' && classifyEmail(e, senderOverrides) !== splitTab) return false;
      if (filterTab === 'unread' && e.isRead) return false;
      if (filterTab === 'flagged' && !e.isFlagged) return false;
      if (filterTab === 'pinned' && !e.isPinned) return false;
      if (filterTab === 'attachments' && !e.hasAttachments) return false;
      if (!isSearching) return true;
      if (serverAnswered) {
        const pinnedOk = filter.isPinned === undefined || Boolean(e.isPinned) === filter.isPinned;
        const domainOk = !filter.domain || matchesEmailFilter(e, { raw: filter.raw, domain: filter.domain, freeTerms: [] });
        return pinnedOk && domainOk;
      }
      return matchesEmailFilter(e, filter);
    });

    // The server already sorted these (its order may differ in detail, e.g. by address).
    if (useServerOrder) return filtered;

    // Sort: Default latest date first (top)
    return filtered.slice().sort((a, b) => {
      if (sortField === 'from') {
        const fromA = a.fromName || a.fromAddress;
        const fromB = b.fromName || b.fromAddress;
        return sortDirection === 'desc' ? fromB.localeCompare(fromA) : fromA.localeCompare(fromB);
      }
      if (sortField === 'subject') {
        const subjA = a.subject || '';
        const subjB = b.subject || '';
        return sortDirection === 'desc' ? subjB.localeCompare(subjA) : subjA.localeCompare(subjB);
      }
      if (sortField === 'size') {
        const sizeA = a.size || 0;
        const sizeB = b.size || 0;
        return sortDirection === 'asc' ? sizeA - sizeB : sizeB - sizeA;
      }
      // Default: By Date
      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      return sortDirection === 'asc' ? timeA - timeB : timeB - timeA;
    });
  }, [localEmails, serverSearchResults, serverSearchQuery, serverSorted, activeFolderId, filterTab, searchQuery, sortField, sortDirection, splitTab, senderOverrides, scopePrefs]);

  const pinnedEmails = useMemo(() => filteredEmails.filter((e) => e.isPinned), [filteredEmails]);
  const unpinnedEmails = useMemo(() => filteredEmails.filter((e) => !e.isPinned), [filteredEmails]);
  const currentIds = useMemo(() => filteredEmails.map((e) => e.id), [filteredEmails]);

  return {
    filteredEmails,
    pinnedEmails,
    unpinnedEmails,
    currentIds,
  };
}
