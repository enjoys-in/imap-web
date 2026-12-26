'use client';

import React, { useState, useCallback } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useMailStore } from '@/stores';
import { useAccountSettingsStore } from '@/stores/useAccountSettingsStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { getDefaultPerAccountSettings } from '@/lib/accountSettingsDefaults';
import { isDraftMessage } from '@/lib/draftUtils';
import { openDraftForEditing } from '@/lib/openDraft';
import { MailMessage, MailMessageMetadata } from '@/types';
import { useSession } from '@/components/providers/SessionProvider';
import { SmtpSetupBanner } from '@/components/settings/SmtpSetupBanner';
import { MailListHeader } from './MailListHeader';
import { MailItemContextMenu } from './MailItemContextMenu';
import { MailListRows } from './MailListRows';
import { MailListSkeleton } from './MailListSkeleton';
import {
  MailListEmptyState,
  MailListErrorState,
  MailListFooter,
  MailListProgressBar,
  MailListSearchBanner,
} from './MailListStatus';
import { useMailListFilterSort } from './useMailListFilterSort';
import { useConversationRows, useConversationViewEnabled } from './useConversationView';
import { useMailListLoadState } from './useMailListLoadState';

type ListEmail = MailMessageMetadata | MailMessage;

const DEFAULT_CARDS_ROWS = getDefaultPerAccountSettings('').appearance.cardsViewRows;

interface MailListProps {
  activeFolderId?: string;
  activeMailId?: string;
  onSelectMail?: (mailId: string) => void;
  width?: number;
  isWideLayout?: boolean;
}

export function MailList({ activeFolderId, activeMailId, onSelectMail, width, isWideLayout }: MailListProps) {
  const readingLayout = useGeneralSettingsStore((s) => s.readingPaneLayout);
  const isWide =
    isWideLayout ??
    (readingLayout === 'fillScreen' ||
      readingLayout === 'popoutOnly' ||
      readingLayout === 'bottom' ||
      (typeof width === 'number' && width >= 480));

  const { selectedMailId, selectedIds, searchQuery, isSearchingServer, selectedAccountId, hasMoreEmails, isLoadingMore } =
    useMailStore(
      useShallow((s) => ({
        selectedMailId: s.selectedMailId,
        selectedIds: s.selectedIds,
        searchQuery: s.searchQuery,
        isSearchingServer: s.isSearchingServer,
        selectedAccountId: s.selectedAccountId,
        hasMoreEmails: s.hasMoreEmails,
        isLoadingMore: s.isLoadingMore,
      }))
    );
  const clearSearch = useMailStore((s) => s.clearSearch);
  const setFilterTab = useMailStore((s) => s.setFilterTab);
  const setSelectedMail = useMailStore((s) => s.setSelectedMail);
  const toggleSelectId = useMailStore((s) => s.toggleSelectId);
  const loadMoreEmails = useMailStore((s) => s.loadMoreEmails);
  const cardsRows = useAccountSettingsStore(
    (s) => s.settingsByAccount[selectedAccountId]?.appearance.cardsViewRows ?? DEFAULT_CARDS_ROWS
  );

  const [contextMenu, setContextMenu] = useState<{ email: ListEmail; position: { x: number; y: number } } | null>(null);
  const activeId = activeMailId || selectedMailId;
  const { account } = useSession();

  const { filteredEmails, pinnedEmails, unpinnedEmails, currentIds } = useMailListFilterSort(activeFolderId);
  const conversationRows = useConversationRows(unpinnedEmails, useConversationViewEnabled());
  const load = useMailListLoadState(activeFolderId, filteredEmails.length);

  const handleSelect = useCallback(
    (id: string) => (onSelectMail ? onSelectMail(id) : setSelectedMail(id === activeId ? null : id)),
    [onSelectMail, setSelectedMail, activeId]
  );
  const handleOpen = useCallback((email: ListEmail) => {
    if (isDraftMessage(email)) void openDraftForEditing(email);
  }, []);
  const handleContextMenu = useCallback((e: React.MouseEvent, email: ListEmail) => {
    e.preventDefault();
    setContextMenu({ email, position: { x: e.clientX, y: e.clientY } });
  }, []);

  return (
    <div
      data-ui="mail-list"
      style={{ width: width ? `${width}px` : undefined }}
      className="w-full flex-1 flex flex-col h-full bg-white dark:bg-[#1f1f1f] transition-colors overflow-hidden min-w-0"
    >
      {account && <SmtpSetupBanner account={account} />}
      <MailListHeader totalEmailsCount={filteredEmails.length} currentEmailIds={currentIds} isWideLayout={isWide} />
      {searchQuery.trim() && (
        <MailListSearchBanner
          query={searchQuery}
          count={filteredEmails.length}
          isSearching={isSearchingServer}
          onClear={clearSearch}
        />
      )}
      <MailListProgressBar active={load.isRefreshing} />

      <div className="flex-1 overflow-y-auto" aria-busy={load.view === 'skeleton' || load.isRefreshing}>
        {load.view === 'skeleton' && <MailListSkeleton isWideLayout={isWide} />}
        {load.view === 'error' && <MailListErrorState message={load.error ?? ''} onRetry={load.retry} />}
        {load.view === 'empty' && (
          <MailListEmptyState
            reason={load.emptyReason}
            onClear={load.emptyReason === 'search' ? clearSearch : () => setFilterTab('all')}
          />
        )}
        {load.view === 'rows' && (
          <>
            <MailListRows
              pinned={pinnedEmails}
              rows={conversationRows}
              activeId={activeId}
              selectedIds={selectedIds}
              isWideLayout={isWide}
              cardsRows={cardsRows}
              onSelect={handleSelect}
              onOpen={handleOpen}
              onToggleCheck={toggleSelectId}
              onContextMenu={handleContextMenu}
            />
            <MailListFooter
              total={filteredEmails.length}
              hasMore={hasMoreEmails && !searchQuery.trim()}
              isLoadingMore={isLoadingMore}
              isWideLayout={isWide}
              onLoadMore={() => void loadMoreEmails()}
            />
          </>
        )}
      </div>

      {contextMenu && (
        <MailItemContextMenu email={contextMenu.email} position={contextMenu.position} onClose={() => setContextMenu(null)} />
      )}
    </div>
  );
}
