'use client';

import React, { useState } from 'react';
import {
  Inbox,
  Send,
  FileEdit,
  Archive,
  AlertOctagon,
  Trash2,
  Folder as FolderIcon,
  MessageSquare,
  Bookmark,
  FileText,
  Users,
  RefreshCw,
} from '@/components/ui/icons';
import { MailFolder, SpecialFolder } from '@/types';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { cn } from '@/lib/utils';
import { folderGlyph } from './folderGlyphs';

interface FolderItemProps {
  folder: MailFolder;
  isSelected: boolean;
  onSelect: (folderId: string) => void;
  onRefresh?: (folder: MailFolder) => Promise<void> | void;
  onContextMenu?: (e: React.MouseEvent, folder: MailFolder) => void;
  onDropEmail?: (emailId: string, folderId: string) => void;
  /** The role whose icon to show, when it isn't the folder's own (a shared mailbox's Sent). */
  iconSpecial?: SpecialFolder;
  /** Nesting level under its parent row, for indenting. */
  depth?: number;
  /** A shared mailbox's folder: its icon carries a small "shared" badge. */
  sharedBadge?: boolean;
}

function getFolderIcon(displayName: string, special: SpecialFolder) {
  const name = displayName.toLowerCase();
  if (name.includes('conversation')) return MessageSquare;
  if (name.includes('important')) return Bookmark;
  if (name.includes('notes')) return FileText;
  if (name.includes('group')) return Users;

  switch (special) {
    case 'Inbox':
      return Inbox;
    case 'Sent':
      return Send;
    case 'Drafts':
      return FileEdit;
    case 'Archive':
      return Archive;
    case 'Junk':
      return AlertOctagon;
    case 'Trash':
      return Trash2;
    default:
      return FolderIcon;
  }
}

export const FolderItem = React.memo(function FolderItem({
  folder,
  isSelected,
  onSelect,
  onRefresh,
  onContextMenu,
  onDropEmail,
  iconSpecial,
  depth = 0,
  sharedBadge = false,
}: FolderItemProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const sidebarMode = useGeneralSettingsStore((s) => s.sidebarMode || 'expanded');
  const folderBadgeStyle = useGeneralSettingsStore((s) => s.folderBadgeStyle || 'unread');
  const isVivid = useGeneralSettingsStore((s) => s.designStyle === 'vivid');
  const isCompact = sidebarMode === 'compact';
  const unread = folder.unreadCount || 0;
  // "Unread" shows the unread count, and the folder's total when nothing is unread.
  const showsUnread = folderBadgeStyle === 'unread' && unread > 0;
  const badgeValue =
    folderBadgeStyle === 'hidden'
      ? 0
      : showsUnread
      ? unread
      : folder.totalCount || 0;
  const role = iconSpecial ?? folder.special;
  const glyph = isVivid ? folderGlyph(role) : null;
  const Icon = glyph?.Icon ?? getFolderIcon(folder.displayName, role);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const emailId = e.dataTransfer.getData('text/plain');
    if (emailId && onDropEmail) {
      onDropEmail(emailId, folder.id);
    }
  };

  const handleRefresh = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onRefresh || isRefreshing) return;
    setIsRefreshing(true);
    try {
      await onRefresh(folder);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(folder.id);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      data-ui="folder-item"
      data-active={isSelected ? 'true' : 'false'}
      title={sharedBadge ? `${folder.displayName} (shared)` : folder.displayName}
      onClick={() => onSelect(folder.id)}
      onKeyDown={handleKeyDown}
      onContextMenu={(e) => onContextMenu && onContextMenu(e, folder)}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={depth > 0 && !isCompact ? { paddingLeft: `${0.75 + depth * 0.875}rem` } : undefined}
      className={cn(
        'w-full flex items-center rounded-md text-sm transition-all text-left select-none group relative cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-accent',
        isCompact ? 'justify-center px-0 py-2' : 'justify-between px-3 py-1.5',
        isSelected
          ? 'bg-accent-soft text-accent-fg font-semibold dark:bg-neutral-800 dark:text-white shadow-xs'
          : 'text-neutral-700 hover:bg-neutral-200/70 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-hover dark:hover:text-white',
        isDragOver && 'border-2 border-dashed border-accent bg-accent/10 dark:bg-accent/20 text-accent-fg'
      )}
    >
      <div className={cn('flex items-center min-w-0', isCompact ? 'justify-center' : 'gap-2.5 truncate')}>
        <span className="relative shrink-0 flex">
          <Icon
            data-glyph={glyph ? '' : undefined}
            style={glyph ? ({ '--glyph': glyph.color } as React.CSSProperties) : undefined}
            className={cn(
              'w-4 h-4 shrink-0 transition-colors',
              isSelected
                ? 'text-accent-fg dark:text-white'
                : 'text-neutral-500 group-hover:text-neutral-700 dark:text-neutral-400 dark:group-hover:text-neutral-200'
            )}
          />
          {sharedBadge && (
            <span
              aria-hidden
              className="absolute -bottom-1 -right-1 flex items-center justify-center w-2.5 h-2.5 rounded-full bg-surface dark:bg-canvas ring-1 ring-surface dark:ring-canvas"
            >
              <Users className="w-2.5 h-2.5 text-sky-600 dark:text-sky-400" />
            </span>
          )}
        </span>
        {!isCompact && <span className="truncate">{folder.displayName}</span>}
      </div>

      {!isCompact && (onRefresh || badgeValue > 0) && (
        <div className="flex items-center gap-1 shrink-0 ml-1.5">
          {onRefresh && (
            <button
              type="button"
              onClick={(e) => void handleRefresh(e)}
              disabled={isRefreshing}
              title={`Refresh ${folder.displayName} from server`}
              aria-label={`Refresh ${folder.displayName} from server`}
              className={cn(
                'p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-opacity cursor-pointer disabled:cursor-wait',
                isSelected
                  ? 'text-accent-fg/80 hover:text-accent-fg dark:text-neutral-300 dark:hover:text-white'
                  : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white',
                isRefreshing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
              )}
            >
              <RefreshCw className={cn('w-3.5 h-3.5', isRefreshing && 'animate-spin')} />
            </button>
          )}
          {badgeValue > 0 && (
            <span
              data-ui="folder-count"
              className={cn(
                'text-xs px-1.5 py-0.5 rounded-full shrink-0 transition-colors min-w-[1.25rem] text-center',
                showsUnread ? 'font-semibold' : 'font-normal',
                isSelected
                  ? 'bg-accent text-white dark:bg-neutral-700 dark:text-white'
                  : showsUnread
                  ? 'text-accent-fg'
                  : 'text-neutral-400 dark:text-neutral-500'
              )}
            >
              {folder.displayName === 'Notes' ? `[${badgeValue}]` : badgeValue}
            </span>
          )}
        </div>
      )}
      {showsUnread && isCompact && (
        <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-accent" />
      )}
    </div>
  );
});
