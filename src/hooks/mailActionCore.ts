import { useMailStore, useToastStore } from '@/stores';
import { snoozeMessages } from '@/lib/snoozeActions';
import { requireSpecialFolder } from './mailActionFolders';
import { deleteWithUndo, moveWithUndo, resolveTargets } from './mailActionBulk';
import { categoryToast } from './mailActionHelpers';
import { getRegisteredFolder } from '@/lib/folders';
import { MailActionEventDetail } from '@/lib/events/mailActionEvents';
import { MailMessage } from '@/types';

export function handleCoreMailAction(
  detail: MailActionEventDetail,
  activeEmail: MailMessage | null,
  explicitEmail: MailMessage | null,
  hasTarget: boolean,
  hasExplicitTarget: boolean,
  hasBulkSelection: boolean
): boolean {
  const mailStore = useMailStore.getState();
  const toastStore = useToastStore.getState();
  const { selectedIds, localEmails, copyEmailToFolder, categorizeEmail, markAsRead, bulkMarkAsRead, toggleFlag, bulkToggleFlag, togglePin, clearSelectedIds } = mailStore;

  switch (detail.action) {
    // Delete / archive / move: confirm batches of 20+, then offer a server-side Undo (mailActionBulk.ts).
    case 'delete':
      if (!hasTarget) return true;
      void deleteWithUndo(resolveTargets(detail, activeEmail?.id ?? null));
      return true;

    case 'delete-permanent':
      if (!hasTarget) return true;
      void deleteWithUndo(resolveTargets(detail, activeEmail?.id ?? null), { permanent: true });
      return true;

    case 'archive': {
      if (!hasTarget) return true;
      const archive = requireSpecialFolder('Archive', 'Archive');
      if (!archive) return true;
      void moveWithUndo(resolveTargets(detail, activeEmail?.id ?? null), {
        folderId: archive.id,
        folderName: archive.displayName,
        verb: 'Archive',
        toastTitle: 'Archived',
      });
      return true;
    }

    case 'move-to': {
      if (!hasTarget || !detail.folderId) return true;
      void moveWithUndo(resolveTargets(detail, activeEmail?.id ?? null), {
        folderId: detail.folderId,
        folderName: detail.folderName || getRegisteredFolder(detail.folderId)?.displayName || 'the selected folder',
        verb: 'Move',
        toastTitle: 'Moved',
      });
      return true;
    }

    case 'copy-to': {
      if (!hasTarget) return true;
      const targetFolder = detail.folderId;
      if (!targetFolder) return true;
      const targetName = detail.folderName || 'Selected Folder';
      if (hasExplicitTarget && detail.targetEmailId) {
        copyEmailToFolder(detail.targetEmailId, targetFolder);
      } else if (hasBulkSelection) {
        selectedIds.forEach((id) => copyEmailToFolder(id, targetFolder));
      } else if (activeEmail) {
        copyEmailToFolder(activeEmail.id, targetFolder);
      }
      toastStore.addToast({ title: 'Copied', description: `Copied message to ${targetName}`, type: 'success' });
      return true;
    }

    case 'categorize': {
      if (!hasTarget) return true;
      const category = detail.category ?? null;
      if (hasExplicitTarget && detail.targetEmailId) {
        categorizeEmail(detail.targetEmailId, category);
      } else if (hasBulkSelection) {
        selectedIds.forEach((id) => categorizeEmail(id, category));
      } else if (activeEmail) {
        categorizeEmail(activeEmail.id, category);
      }
      toastStore.addToast(categoryToast(category, explicitEmail ?? activeEmail));
      return true;
    }

    case 'snooze': {
      if (!hasTarget) return true;
      // Real snooze: server keyword with the wake time, hidden until due (src/lib/snoozeActions.ts).
      const ids =
        hasExplicitTarget && detail.targetEmailId
          ? [detail.targetEmailId]
          : hasBulkSelection
          ? [...selectedIds]
          : activeEmail
          ? [activeEmail.id]
          : [];
      if (hasBulkSelection && !hasExplicitTarget) clearSelectedIds();
      void snoozeMessages(ids, detail.snoozeUntil);
      return true;
    }

    case 'toggle-read':
    case 'mark-read':
    case 'mark-unread': {
      if (!hasTarget) return true;
      const nextRead = detail.action === 'mark-read' ? true : detail.action === 'mark-unread' ? false : activeEmail ? !activeEmail.isRead : true;
      if (hasExplicitTarget && detail.targetEmailId) {
        markAsRead(detail.targetEmailId, nextRead);
      } else if (hasBulkSelection) {
        bulkMarkAsRead(nextRead);
      } else if (activeEmail) {
        markAsRead(activeEmail.id, nextRead);
      }
      toastStore.addToast({ title: nextRead ? 'Marked as read' : 'Marked as unread', description: activeEmail?.subject || '', type: 'info' });
      return true;
    }

    case 'toggle-flag': {
      if (!hasTarget) return true;
      if (hasExplicitTarget && detail.targetEmailId) {
        toggleFlag(detail.targetEmailId);
      } else if (hasBulkSelection) {
        bulkToggleFlag(true);
      } else if (activeEmail) {
        toggleFlag(activeEmail.id);
      }
      toastStore.addToast({ title: 'Flag Updated', description: activeEmail?.subject || '', type: 'info' });
      return true;
    }

    case 'set-flag-due': {
      if (!hasTarget) return true;
      const label = detail.dueDateLabel || 'Today';
      if (label === 'Clear flag') {
        if (activeEmail && activeEmail.isFlagged) toggleFlag(activeEmail.id);
        toastStore.addToast({ title: 'Flag Cleared', description: 'Removed follow-up flag', type: 'info' });
      } else {
        if (activeEmail && !activeEmail.isFlagged) toggleFlag(activeEmail.id);
        toastStore.addToast({ title: 'Flagged for Follow-up', description: `Due: ${label}`, type: 'info' });
      }
      return true;
    }

    case 'toggle-pin': {
      const pinId = detail.targetEmailId || activeEmail?.id;
      if (pinId) {
        const email = localEmails.find((e) => e.id === pinId);
        const nextPinned = email ? !email.isPinned : true;
        togglePin(pinId);
        toastStore.addToast({ title: nextPinned ? 'Pinned to Top' : 'Unpinned', description: email?.subject || '', type: 'info' });
      }
      return true;
    }

    default:
      return false;
  }
}
