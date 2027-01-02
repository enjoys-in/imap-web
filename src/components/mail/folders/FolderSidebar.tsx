'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronRight } from '@/components/ui/icons';
import { useMailStore } from '@/stores';
import { useFolderStore } from '@/stores/useFolderStore';
import { useToastStore } from '@/stores/useToastStore';
import { syncSingleFolder } from '@/lib/api/handlers/folder';
import { refreshFolderEmails } from '@/lib/mailSync';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useFolders, useAccounts } from '@/hooks/useEmailsQuery';
import { FolderListSkeleton } from './FolderListSkeleton';
import { FolderItem } from './FolderItem';
import { FolderContextMenu } from './FolderContextMenu';
import { SidebarQuota } from './SidebarQuota';
import { SidebarUpcomingMeetings } from './SidebarUpcomingMeetings';
import { SidebarAccountsList } from './SidebarAccountsList';
import { SidebarAllInboxes } from './SidebarAllInboxes';
import { useUnifiedInboxHash } from '../unified/useUnifiedInboxHash';
import { SidebarFolderActions } from './SidebarFolderActions';
import { SidebarSmartFolders } from './SidebarSmartFolders';
import { SidebarSharedMailboxes } from './SidebarSharedMailboxes';
import { flattenSharedFolders, isSharedFolder, roleOf, splitSharedFolders } from '@/lib/sharedFolders';
import { MailFolder } from '@/types';
import { isFavoriteFolder, useFavoriteFoldersStore } from '@/stores/useFavoriteFoldersStore';
import { dispatchMailAction } from '@/lib/events/mailActionEvents';
import { getClientConfig } from '@/config/clientConfig';

const NO_FOLDERS: MailFolder[] = [];

interface FolderSidebarProps {
  activeFolderId?: string;
  accountIndex?: number;
  onSelectFolder?: (folderId: string) => void;
  width?: number;
}

export function FolderSidebar({
  activeFolderId,
  accountIndex = 0,
  onSelectFolder,
  width,
}: FolderSidebarProps) {
  const selectedAccountId = useMailStore((s) => s.selectedAccountId);
  const storeFolderId = useMailStore((s) => s.selectedFolderId);
  const setStoreFolder = useMailStore((s) => s.setSelectedFolder);
  const sidebarMode = useGeneralSettingsStore((s) => s.sidebarMode || 'expanded');
  const isCompactRail = sidebarMode === 'compact';

  const [contextMenu, setContextMenu] = useState<{ folder: MailFolder; position: { x: number; y: number } } | null>(null);
  const [isFavOpen, setIsFavOpen] = useState(true);
  const [isPrimaryOpen, setIsPrimaryOpen] = useState(true);

  const isUnifiedInbox = useUnifiedInboxHash();
  const currentFolder = isUnifiedInbox ? '' : activeFolderId || storeFolderId;
  const handleSelect = onSelectFolder || setStoreFolder;
  const { data: accounts } = useAccounts();

  const userIdx = typeof accountIndex === 'number' ? accountIndex : 0;
  const primaryAccount = accounts?.[userIdx] || accounts?.[0] || { id: selectedAccountId, email: '' };
  const otherAccounts = accounts?.filter((_, idx) => idx !== userIdx) || [];
  const appVersion = getClientConfig().appVersion;

  const activeAccId = primaryAccount.id || selectedAccountId;
  const { data: folders, isLoading: foldersLoading } = useFolders(activeAccId);

  const foldersWithCounts = folders ?? NO_FOLDERS;
  // Shared mailboxes get their own "Shared" section; the account's tree lists only its own folders.
  const { own: ownFolders, mailboxes: sharedMailboxes } = useMemo(
    () => splitSharedFolders(foldersWithCounts),
    [foldersWithCounts]
  );
  // Shared mailboxes listed without rights get them looked up, so read-only ones show and act as such.
  const sharedWithoutRights = sharedMailboxes.filter((m) => !m.access).length;
  useEffect(() => {
    if (activeAccId && sharedWithoutRights > 0) void useFolderStore.getState().learnSharedRights(activeAccId);
  }, [activeAccId, sharedWithoutRights]);

  const railFolders = useMemo(
    () => [...ownFolders, ...flattenSharedFolders(sharedMailboxes)],
    [ownFolders, sharedMailboxes]
  );

  const favoriteIds = useFavoriteFoldersStore((s) => s.favoriteIds);
  const favoriteFolders = foldersWithCounts.filter((f) => isFavoriteFolder(f, favoriteIds));
  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  const handleContextMenu = (e: React.MouseEvent, folder: MailFolder) => {
    e.preventDefault();
    setContextMenu({ folder, position: { x: e.clientX, y: e.clientY } });
  };

  const handleDropEmail = (emailId: string, folderId: string) => {
    dispatchMailAction({ action: 'move-to', targetEmailId: emailId, folderId });
  };

  const handleRefreshFolder = useCallback(
    async (folder: MailFolder) => {
      const targetAccountId = folder.accountId || activeAccId || undefined;
      try {
        await syncSingleFolder(folder.fullName);
        if (targetAccountId) {
          await useFolderStore.getState().syncFolders(targetAccountId, folder.id);
        }
        if (currentFolder === folder.id) {
          await useMailStore.getState().fetchEmails(folder.id, targetAccountId, { force: true });
        } else {
          await refreshFolderEmails(folder, targetAccountId, { stored: false });
        }
      } catch (err) {
        useToastStore.getState().addToast({
          title: `Couldn't refresh ${folder.displayName}`,
          description: err instanceof Error ? err.message : 'Server did not respond.',
          type: 'error',
        });
      }
    },
    [activeAccId, currentFolder]
  );

  return (
    <div
      data-ui="sidebar"
      style={{ width: isCompactRail ? '56px' : (width ? `${width}px` : undefined) }}
      className={`${isCompactRail ? 'w-14' : 'w-64'} bg-surface dark:bg-canvas text-neutral-700 dark:text-neutral-300 border-r border-neutral-200 dark:border-neutral-800 flex flex-col h-full shrink-0 transition-all`}
    >
      <div className={`flex-1 overflow-y-auto ${isCompactRail ? 'px-1.5 py-2 space-y-2' : 'px-2 py-3 space-y-4'}`}>
        <SidebarAllInboxes compact={isCompactRail} />
        {/* Favorites Section */}
        {!isCompactRail && (
          <div>
            <button
              type="button"
              aria-expanded={isFavOpen}
              onClick={() => setIsFavOpen((v) => !v)}
              className="w-full flex items-center justify-between px-2 py-1 text-xs font-semibold text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-out ${isFavOpen ? 'rotate-90' : ''}`} />
                <span>Favorites</span>
              </div>
            </button>

            {favoriteFolders.length > 0 && (
              <div
                aria-hidden={!isFavOpen}
                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                  isFavOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="space-y-0.5 mt-1 pl-2">
                    {favoriteFolders.map((folder) => (
                      <FolderItem
                        key={folder.id}
                        folder={folder}
                        isSelected={currentFolder === folder.id}
                        onSelect={handleSelect}
                        onRefresh={handleRefreshFolder}
                        onContextMenu={handleContextMenu}
                        onDropEmail={handleDropEmail}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Primary Account & Folder Tree */}
        <div>
          {!isCompactRail && (
            <button
              type="button"
              aria-expanded={isPrimaryOpen}
              onClick={() => setIsPrimaryOpen((v) => !v)}
              className="w-full flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:text-neutral-900 dark:hover:text-white truncate transition-colors cursor-pointer"
            >
              <ChevronRight className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-out ${isPrimaryOpen ? 'rotate-90' : ''}`} />
              <span className="truncate">{primaryAccount.email}</span>
            </button>
          )}

          {isCompactRail ? (
            foldersLoading && !folders ? (
              <FolderListSkeleton compact />
            ) : (
              <div className="space-y-1">
                {railFolders.map((folder) => (
                  <FolderItem
                    key={folder.id}
                    folder={folder}
                    {...(isSharedFolder(folder) ? { sharedBadge: true, iconSpecial: roleOf(folder.displayName) } : {})}
                    isSelected={currentFolder === folder.id}
                    onSelect={handleSelect}
                    onContextMenu={handleContextMenu}
                    onDropEmail={handleDropEmail}
                  />
                ))}
              </div>
            )
          ) : (
            <div
              aria-hidden={!isPrimaryOpen}
              className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                isPrimaryOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
              }`}
            >
              <div className="overflow-hidden">
                {foldersLoading && !folders ? (
                  <FolderListSkeleton compact={false} />
                ) : (
                  <div className="space-y-0.5 mt-1 pl-2">
                    {ownFolders.map((folder) => (
                      <FolderItem
                        key={folder.id}
                        folder={folder}
                        isSelected={currentFolder === folder.id}
                        onSelect={handleSelect}
                        onRefresh={handleRefreshFolder}
                        onContextMenu={handleContextMenu}
                        onDropEmail={handleDropEmail}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {!isCompactRail && (
          <SidebarSharedMailboxes
            mailboxes={sharedMailboxes}
            currentFolder={currentFolder}
            onSelect={handleSelect}
            onRefresh={handleRefreshFolder}
            onContextMenu={handleContextMenu}
            onDropEmail={handleDropEmail}
          />
        )}

        {!isCompactRail && <SidebarAccountsList accounts={accounts} otherAccounts={otherAccounts} />}

        {!isCompactRail && <SidebarSmartFolders />}

        {!isCompactRail && <SidebarFolderActions activeAccId={activeAccId} />}
      </div>

      {/* Upcoming Meetings Accordion Section */}
      {!isCompactRail && <SidebarUpcomingMeetings />}

      {/* Docked Quota Section: Just above version footer */}
      {!isCompactRail && <SidebarQuota />}

      {/* Docked Bottom Version Footer */}
      {!isCompactRail && (
        <div title={`AirSend IMAP Web v ${appVersion}`} className="py-2 px-3 border-t border-neutral-200 dark:border-neutral-800/80 flex items-center justify-between text-[0.6875rem] text-neutral-500 shrink-0 select-none bg-neutral-200/40 dark:bg-surface/40">
          <span className="font-medium text-neutral-600 dark:text-neutral-400 tracking-tight">AirSend IMAP Web</span>
          <span className="font-mono text-[0.625rem] px-1.5 py-0.5 rounded bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-300 dark:border-neutral-700/60">
            v {appVersion}
          </span>
        </div>
      )}

      {contextMenu && (
        <FolderContextMenu
          folder={contextMenu.folder}
          position={contextMenu.position}
          onClose={closeContextMenu}
        />
      )}

    </div>
  );
}
