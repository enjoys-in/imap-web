import { useMailStore, useToastStore } from '@/stores';
import { snoozeMessages } from '@/lib/snoozeActions';
import { requireSpecialFolder } from './mailActionFolders';
import { deleteWithUndo, moveWithUndo, resolveTargets, type ActionTargets } from './mailActionBulk';
import { categoryToast } from './mailActionHelpers';
import { getRegisteredFolder } from '@/lib/folders';
import { clearFollowUpTask, flagDueDate, scheduleFollowUpTask } from './mailActionFollowUp';
import { MailActionEventDetail } from '@/lib/events/mailActionEvents';
import { isImportant } from '@/lib/important';
import { MailMessage } from '@/types';

const describeTargets = ({ refs, rows }: ActionTargets): string =>
  refs.length === 1 ? rows[0]?.subject || '' : `${refs.length} messages`;

async function copyWithToast(targets: ActionTargets, folderId: string, folderName?: string): Promise<void> {
  const name = folderName || getRegisteredFolder(folderId)?.displayName || 'the selected folder';
  const { copyEmailToFolder } = useMailStore.getState();
  const results = await Promise.all(targets.refs.map((ref) => copyEmailToFolder(ref.id, folderId, ref.folderId)));
  const copied = results.filter(Boolean).length;
  const failed = results.length - copied;
  useToastStore.getState().addToast(
    failed === 0
      ? { title: 'Copied', description: `${copied === 1 ? 'Message' : `${copied} messages`} copied to ${name}.`, type: 'success' }
      : { title: 'Could not copy', description: `The server did not accept ${failed === 1 ? 'the copy' : `${failed} copies`}.`, type: 'error' }
  );
}

export function handleCoreMailAction(
  detail: MailActionEventDetail,
  activeEmail: MailMessage | null,
  hasTarget: boolean
): boolean {
  const mailStore = useMailStore.getState();
  const toastStore = useToastStore.getState();
  const targets = hasTarget ? resolveTargets(detail, activeEmail) : null;

  switch (detail.action) {
    // Delete / archive / move: confirm batches of 20+, then offer a server-side Undo (mailActionBulk.ts).
    case 'delete':
      if (!targets) return true;
      void deleteWithUndo(targets);
      return true;

    case 'delete-permanent':
      if (!targets) return true;
      void deleteWithUndo(targets, { permanent: true });
      return true;

    case 'archive': {
      if (!targets) return true;
      const archive = requireSpecialFolder('Archive', 'Archive');
      if (!archive) return true;
      void moveWithUndo(targets, {
        folderId: archive.id,
        folderName: archive.displayName,
        verb: 'Archive',
        toastTitle: 'Archived',
      });
      return true;
    }

    case 'move-to': {
      if (!targets || !detail.folderId) return true;
      void moveWithUndo(targets, {
        folderId: detail.folderId,
        folderName: detail.folderName || getRegisteredFolder(detail.folderId)?.displayName || 'the selected folder',
        verb: 'Move',
        toastTitle: 'Moved',
      });
      return true;
    }

    case 'copy-to': {
      if (!targets || !detail.folderId) return true;
      void copyWithToast(targets, detail.folderId, detail.folderName);
      return true;
    }

    case 'categorize': {
      if (!targets) return true;
      const category = detail.category ?? null;
      targets.refs.forEach((ref) => mailStore.categorizeEmail(ref.id, category, ref.folderId));
      toastStore.addToast(categoryToast(category, activeEmail));
      return true;
    }

    case 'snooze': {
      if (!targets) return true;
      if (targets.fromSelection) mailStore.clearSelectedIds();
      void snoozeMessages(targets.rows, detail.snoozeUntil);
      return true;
    }

    case 'toggle-read':
    case 'mark-read':
    case 'mark-unread': {
      if (!targets) return true;
      // Toggling a mixed selection reads all of it first, as flagging does.
      const nextRead =
        detail.action === 'toggle-read' ? !targets.rows.length || targets.rows.some((row) => !row.isRead) : detail.action === 'mark-read';
      if (targets.refs.length === 1) mailStore.markAsRead(targets.refs[0].id, nextRead, targets.refs[0].folderId);
      else mailStore.bulkMarkAsRead(nextRead, targets.refs);
      toastStore.addToast({ title: nextRead ? 'Marked as read' : 'Marked as unread', description: describeTargets(targets), type: 'info' });
      return true;
    }

    case 'toggle-flag': {
      if (!targets) return true;
      const nextFlagged = !targets.rows.length || targets.rows.some((row) => !row.isFlagged);
      mailStore.bulkToggleFlag(nextFlagged, targets.refs);
      toastStore.addToast({ title: nextFlagged ? 'Flagged' : 'Flag cleared', description: describeTargets(targets), type: 'info' });
      return true;
    }

    case 'toggle-important': {
      if (!targets) return true;
      const important = !targets.rows.length || targets.rows.some((row) => !isImportant(row));
      mailStore.markImportant(important, targets.refs);
      toastStore.addToast({ title: important ? 'Marked as important' : 'No longer important', description: describeTargets(targets), type: 'info' });
      return true;
    }

    case 'set-flag-due': {
      if (!targets) return true;
      const label = detail.dueDateLabel || 'Today';
      if (label === 'Clear flag') {
        mailStore.bulkToggleFlag(false, targets.refs);
        targets.rows.forEach(clearFollowUpTask);
        toastStore.addToast({ title: 'Flag cleared', description: describeTargets(targets), type: 'info' });
        return true;
      }
      mailStore.bulkToggleFlag(true, targets.refs);
      const due = flagDueDate(label);
      if (due) targets.rows.forEach((row) => scheduleFollowUpTask(row, due));
      toastStore.addToast({
        title: 'Flagged for follow-up',
        description: due ? `Added to To Do, due ${due.toLocaleDateString()}.` : describeTargets(targets),
        type: 'info',
      });
      return true;
    }

    case 'toggle-pin': {
      if (!targets) return true;
      const nextPinned = targets.rows.some((row) => !row.isPinned);
      targets.rows.filter((row) => Boolean(row.isPinned) !== nextPinned).forEach((row) => mailStore.togglePin(row.id, row.folderId));
      toastStore.addToast({ title: nextPinned ? 'Pinned to top' : 'Unpinned', description: describeTargets(targets), type: 'info' });
      return true;
    }

    default:
      return false;
  }
}
