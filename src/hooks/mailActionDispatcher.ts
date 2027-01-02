import { useMailStore, useComposeStore, useToastStore } from '@/stores';
import { MailActionEventDetail } from '@/lib/events/mailActionEvents';
import { findRow } from '@/lib/mailRows';
import type { MailMessage } from '@/types';
import { handleCoreMailAction } from './mailActionCore';
import { handleAdvancedMailAction } from './mailActionAdvanced';
import { undoLastMove } from './mailActionUndo';
import { resolveTargets } from './mailActionBulk';
import { READ_ONLY_MESSAGE, WRITE_ACTIONS, isReadOnlyFolder } from '@/lib/sharedAccess';

/** A change to mail in a read-only shared mailbox, or a move or copy into one. */
function touchesReadOnly(detail: MailActionEventDetail, activeEmail: MailMessage | null, hasTarget: boolean): boolean {
  if ((detail.action === 'move-to' || detail.action === 'copy-to') && isReadOnlyFolder(detail.folderId)) return true;
  if (!WRITE_ACTIONS.has(detail.action) || !hasTarget) return false;
  return resolveTargets(detail, activeEmail).refs.some((ref) => isReadOnlyFolder(ref.folderId));
}

/**
 * Central action processor for all email actions dispatched across the application.
 * Executes optimistic store updates, calls real backend IMAP/REST APIs, and triggers user toasts.
 */
export function dispatchMailAction(detail: MailActionEventDetail) {
  if (!detail || !detail.action) return;

  const mailStore = useMailStore.getState();
  const composeStore = useComposeStore.getState();
  const toastStore = useToastStore.getState();

  const { selectedIds, selectedMailId, selectedMailFolderId, undoLastAction, setSelectedMail, clearSelectedIds } = mailStore;

  const explicitEmail =
    detail.targetEmail ?? detail.targetEmails?.[0] ?? findRow(mailStore, detail.targetEmailId, detail.targetFolderId) ?? null;
  const activeEmail = (explicitEmail || findRow(mailStore, selectedMailId, selectedMailFolderId) || null) as MailMessage | null;
  const hasExplicitTarget = Boolean(detail.targetEmailId || detail.targetEmails?.length);
  const hasBulkSelection = !hasExplicitTarget && selectedIds.length > 0;
  const hasTarget = hasExplicitTarget || hasBulkSelection || Boolean(activeEmail);

  // Menus leave these out; this stops shortcuts, drag and drop and toolbars too.
  if (touchesReadOnly(detail, activeEmail, hasTarget)) {
    toastStore.addToast({ title: 'Read only', description: READ_ONLY_MESSAGE, type: 'warning' });
    return;
  }

  // 1. Try Core Actions (delete, archive, move, copy, categorize, snooze, flag, pin, read)
  const handledCore = handleCoreMailAction(detail, activeEmail, hasTarget);
  if (handledCore) return;

  // 2. Try Advanced & Security Actions (junk, phishing, concern, block, allow, mute, search, task, contact, eml, source)
  const handledAdv = handleAdvancedMailAction(detail, activeEmail, hasTarget);
  if (handledAdv) return;

  // 3. Communications & UI Actions
  switch (detail.action) {
    case 'reply':
      if (activeEmail) composeStore.openReply(activeEmail, false);
      break;

    case 'reply-all':
      if (activeEmail) composeStore.openReply(activeEmail, true);
      break;

    case 'forward':
      if (activeEmail) composeStore.openForward(activeEmail);
      break;

    case 'undo': {
      // A read, flag, category or pin change is only on record while it is newer than the last move or delete.
      const ok = undoLastAction();
      if (!ok && undoLastMove()) break;
      toastStore.addToast({
        title: ok ? 'Action Undone' : 'Nothing to Undo',
        description: ok ? 'Restored previous state' : 'No recent actions to revert',
        type: 'info',
      });
      break;
    }

    case 'deselect':
      setSelectedMail(null);
      clearSelectedIds();
      if (typeof window !== 'undefined' && window.location.hash.includes('/')) {
        const folderPart = window.location.hash.split('/')[0];
        window.history.replaceState(null, '', folderPart);
      }
      toastStore.addToast({ title: 'Deselected', description: 'Cleared active selection', type: 'info' });
      break;
  }
}
