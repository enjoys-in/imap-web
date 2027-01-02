'use client';

import { emptyFolderWithConfirm } from '@/hooks/mailActionBulk';
import React from 'react';
import { ContextMenu, ContextMenuItem } from '@/components/ui/ContextMenu';
import { MailFolder } from '@/types';
import { folderSlug, isCustomFolder as isCustomFolderKind } from '@/lib/folders';
import { useFolderStore } from '@/stores/useFolderStore';
import {
  ExternalLink,
  MailCheck,
  FolderPlus,
  Star,
  Trash2,
  FolderInput,
  Edit2,
  FolderX,
} from '@/components/ui/icons';
import { activeSessionIndex } from '@/lib/accounts/switchAccount';
import { getAccountMailPath } from '@/lib/accountRouter';
import { isFavoriteFolder, useFavoriteFoldersStore } from '@/stores/useFavoriteFoldersStore';
import { useToastStore } from '@/stores/useToastStore';
import { useMailStore } from '@/stores/useMailStore';
import { useAlertStore } from '@/stores/useAlertStore';
import { foldersApi } from '@/lib/api';
import { canCreateSubfolder, canDeleteFolder, isReadOnlyFolder } from '@/lib/sharedAccess';

interface FolderContextMenuProps {
  folder: MailFolder | null;
  position: { x: number; y: number } | null;
  onClose: () => void;
}

export function FolderContextMenu({
  folder,
  position,
  onClose,
}: FolderContextMenuProps) {
  const addToast = useToastStore((s) => s.addToast);
  const markFolderAsRead = useMailStore((s) => s.markFolderAsRead);
  const isFavorite = useFavoriteFoldersStore((s) => (folder ? isFavoriteFolder(folder, s.favoriteIds) : false));
  const toggleFavorite = useFavoriteFoldersStore((s) => s.toggle);

  if (!folder || !position) return null;

  // A shared folder offers only what its rights allow: read only, no subfolders, renaming or emptying.
  const readOnly = isReadOnlyFolder(folder);
  const isCustomFolder = isCustomFolderKind(folder) && canDeleteFolder(folder);
  const isTrashOrJunk = !readOnly && (folder.special === 'Trash' || folder.special === 'Junk');

  const items: ContextMenuItem[] = [
    ...(readOnly ? [{ label: 'Read-only shared mailbox', heading: true }] : []),
    {
      label: 'Open in new window',
      icon: ExternalLink,
      onClick: () => {
        window.open(getAccountMailPath(activeSessionIndex(), folderSlug(folder)), '_blank');
      },
    },
    {
      label: 'Mark all as read',
      icon: MailCheck,
      disabled: folder.unreadCount === 0,
      onClick: async () => {
        const ok = await markFolderAsRead(folder.id);
        addToast(
          ok
            ? { title: 'Marked as read', description: `All items in ${folder.displayName} marked as read.`, type: 'success' }
            : { title: 'Could not mark as read', description: 'The server did not accept the change.', type: 'error' }
        );
      },
    },
    ...(canCreateSubfolder(folder) && !readOnly
      ? [
          {
            label: 'New subfolder',
            icon: FolderPlus,
            onClick: async () => {
              const subName = await useAlertStore.getState().showPrompt({
                title: 'New Subfolder',
                description: `Enter a name for the subfolder inside "${folder.displayName}":`,
                label: 'Subfolder name',
                placeholder: 'e.g. Archives, 2026',
                confirmText: 'Create subfolder',
              });
              if (!subName?.trim()) return;
              try {
                const res = await foldersApi.createFolder(folder.accountId, subName.trim(), folder.fullName || folder.displayName);
                void useFolderStore.getState().syncFolders(folder.accountId);
                addToast({ title: 'Subfolder Created', description: (res as any)?.message || `Created "${subName.trim()}" inside ${folder.displayName}.`, type: 'success' });
              } catch (err: any) {
                addToast({ title: 'Failed to create subfolder', description: err?.message || 'Could not create subfolder on the server.', type: 'error' });
              }
            },
          },
        ]
      : []),
    {
      label: isFavorite ? 'Remove from Favorites' : 'Add to Favorites',
      icon: Star,
      onClick: () => {
        toggleFavorite(folder.id);
        addToast({ title: isFavorite ? 'Removed from Favorites' : 'Added to Favorites', description: folder.displayName, type: 'info' });
      },
    },
    { divider: true, label: '', onClick: () => {} },
  ];

  if (isCustomFolder) {
    items.push({
      label: 'Rename folder',
      icon: Edit2,
      onClick: async () => {
        const newName = await useAlertStore.getState().showPrompt({
          title: 'Rename Folder',
          description: `Rename folder "${folder.displayName}" to:`,
          defaultValue: folder.displayName,
          label: 'New name',
          placeholder: 'Enter new folder name...',
          confirmText: 'Rename',
        });
        if (!newName?.trim() || newName.trim() === folder.displayName) return;
        try {
          const res = await foldersApi.renameFolder(folder.id, newName.trim(), folder.fullName || folder.displayName);
          void useFolderStore.getState().syncFolders(folder.accountId);
          addToast({ title: 'Folder Renamed', description: (res as any)?.message || `Renamed to ${newName.trim()}.`, type: 'success' });
        } catch (err: any) {
          addToast({ title: 'Rename Failed', description: err?.message || 'Could not rename folder on the server.', type: 'error' });
        }
      },
    });

    items.push({
      label: 'Delete folder',
      icon: FolderX,
      destructive: true,
      onClick: async () => {
        const confirm = await useAlertStore.getState().showConfirm({
          title: 'Delete Folder',
          description: `Are you sure you want to delete folder "${folder.displayName}"? The ${folder.totalCount} message${folder.totalCount === 1 ? '' : 's'} inside will be permanently deleted. This cannot be undone.`,
          confirmText: 'Delete',
          cancelText: 'Cancel',
          type: 'warning',
        });
        if (!confirm) return;
        try {
          const res = await foldersApi.deleteFolder(folder.id, folder.fullName || folder.displayName);
          void useFolderStore.getState().syncFolders(folder.accountId);
          addToast({ title: 'Folder Deleted', description: (res as any)?.message || `Removed folder ${folder.displayName}.`, type: 'success' });
        } catch (err: any) {
          addToast({ title: 'Delete Failed', description: err?.message || 'Could not delete folder from the server.', type: 'error' });
        }
      },
    });
  }

  if (isTrashOrJunk) {
    items.push({
      label: folder.special === 'Trash' ? 'Empty Deleted Items' : 'Empty Junk Email',
      icon: Trash2,
      destructive: true,
      // Confirms first, then reports the server's result.
      onClick: () => void emptyFolderWithConfirm(folder.id),
    });
  }

  return (
    <ContextMenu
      items={items}
      x={position.x}
      y={position.y}
      onClose={onClose}
    />
  );
}
