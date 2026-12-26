import { useAlertStore, useMailStore, useToastStore } from '@/stores';
import { getRegisteredFolder } from '@/lib/folders';
import { findRow, refsForIds, rowsForRefs, type MessageRef } from '@/lib/mailRows';
import type { MailActionEventDetail } from '@/lib/events/mailActionEvents';
import type { MailMessageMetadata } from '@/types';
import { getSpecialFolder } from './mailActionFolders';
import { offerUndo } from './mailActionUndo';

/** Bulk deletes and moves at or above this size ask for confirmation first. */
export const BULK_CONFIRM_THRESHOLD = 20;

export interface ActionTargets {
  refs: MessageRef[];
  rows: MailMessageMetadata[];
  fromSelection: boolean;
}

export function targetsFromRows(rows: MailMessageMetadata[], fromSelection = false): ActionTargets {
  return { refs: rows.map(({ id, folderId }) => ({ id, folderId })), rows, fromSelection };
}

export function resolveTargets(detail: MailActionEventDetail, active: MailMessageMetadata | null): ActionTargets {
  const store = useMailStore.getState();
  if (detail.targetEmails?.length) return targetsFromRows(detail.targetEmails);
  if (detail.targetEmailId) {
    const known = detail.targetEmail?.id === detail.targetEmailId ? detail.targetEmail : undefined;
    const folderId = known?.folderId ?? detail.targetFolderId;
    const row = findRow(store, detail.targetEmailId, folderId) ?? known;
    if (row) return targetsFromRows([row]);
    return { refs: [{ id: detail.targetEmailId, folderId: folderId ?? store.selectedFolderId }], rows: [], fromSelection: false };
  }
  if (store.selectedIds.length > 0) {
    const refs = refsForIds(store, store.selectedIds, store.selectedFolderId);
    return { refs, rows: rowsForRefs(store, refs), fromSelection: true };
  }
  return targetsFromRows(active ? [active] : []);
}

const plural = (n: number, word = 'message') => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Resolves true when the action may proceed (small batches never ask). */
export function confirmBulk(count: number, action: string, destination?: string): Promise<boolean> {
  if (count < BULK_CONFIRM_THRESHOLD) return Promise.resolve(true);
  return useAlertStore.getState().showConfirm({
    title: `${action} ${plural(count)}?`,
    description: destination
      ? `${plural(count)} will be moved to ${destination}. You can undo this right after.`
      : `${plural(count)} will be permanently deleted. This cannot be undone.`,
    type: 'warning',
    confirmText: action,
    cancelText: 'Cancel',
  });
}

export interface MoveOptions {
  folderId: string;
  folderName: string;
  /** Verb for the confirm dialog, e.g. "Move", "Archive". */
  verb: string;
  toastTitle: string;
  toastType?: 'success' | 'info';
}

/** Moves messages (with confirm for big batches) and offers a server-side Undo. */
export async function moveWithUndo(targets: ActionTargets, options: MoveOptions): Promise<void> {
  const refs = targets.refs.filter((ref) => ref.folderId !== options.folderId);
  if (refs.length === 0) {
    if (targets.refs.length > 0) {
      useToastStore.getState().addToast({ title: 'Nothing to move', description: `Already in ${options.folderName}.`, type: 'info' });
    }
    return;
  }
  if (!(await confirmBulk(refs.length, options.verb, options.folderName))) return;

  const store = useMailStore.getState();
  const rows = targets.rows.filter((row) => row.folderId !== options.folderId);
  store.bulkMoveToFolder(options.folderId, refs);
  if (targets.fromSelection) store.clearSelectedIds();
  const description = refs.length === 1 ? `Moved to ${options.folderName}` : `${plural(refs.length)} moved to ${options.folderName}`;
  offerUndo({ rows, target: options.folderId }, options.toastTitle, description, options.toastType);
}

/** Asks before anything is deleted for good, however few messages. */
function confirmPermanent(count: number): Promise<boolean> {
  return useAlertStore.getState().showConfirm({
    title: count === 1 ? 'Delete permanently?' : `Delete ${plural(count)} permanently?`,
    description: `${count === 1 ? 'This message' : plural(count)} will be deleted for good. This cannot be undone.`,
    type: 'warning',
    confirmText: 'Delete permanently',
    cancelText: 'Cancel',
  });
}

/**
 * Deletes messages. Into Trash: confirm for big batches, with Undo. For good
 * (inside Trash, no Trash folder, or `permanent`, e.g. Shift+Delete): always confirm.
 */
export async function deleteWithUndo(targets: ActionTargets, options: { permanent?: boolean } = {}): Promise<void> {
  const { refs, rows, fromSelection } = targets;
  if (refs.length === 0) return;
  const trash = getSpecialFolder('Trash');
  const intoTrash =
    !options.permanent && Boolean(trash) && rows.length > 0 && rows.every((m) => m.folderId !== trash?.id);
  const ok = intoTrash
    ? await confirmBulk(refs.length, 'Delete', trash?.displayName)
    : await confirmPermanent(refs.length);
  if (!ok) return;

  const deleteOptions = { permanent: Boolean(options.permanent) };
  const store = useMailStore.getState();
  if (refs.length === 1) store.deleteEmail(refs[0].id, refs[0].folderId, deleteOptions);
  else store.bulkDelete(deleteOptions, refs);
  if (fromSelection) store.clearSelectedIds();

  const description = refs.length === 1 ? 'Message deleted' : `${plural(refs.length)} deleted`;
  if (intoTrash && trash) {
    offerUndo({ rows, target: trash.id }, 'Deleted', description, 'info');
  } else {
    const permanent =
      options.permanent || (rows.length > 0 && (!trash || rows.some((m) => m.folderId === trash.id)));
    useToastStore.getState().addToast({ title: permanent ? 'Deleted permanently' : 'Deleted', description, type: 'info' });
  }
}

/** Empties Junk or Trash after confirmation. Shared by the toolbar, folder menu and settings. */
export async function emptyFolderWithConfirm(folderId: string): Promise<void> {
  const folder = getRegisteredFolder(folderId);
  const name = folder?.displayName ?? 'this folder';
  const count = folder?.totalCount ?? 0;
  const ok = await useAlertStore.getState().showConfirm({
    title: `Empty ${name}?`,
    description: `${count ? plural(count) : 'Every message'} in ${name} will be permanently deleted. This cannot be undone.`,
    type: 'warning',
    confirmText: 'Empty folder',
    cancelText: 'Cancel',
  });
  if (!ok) return;
  const result = await useMailStore.getState().emptyFolder(folderId);
  useToastStore.getState().addToast(
    result.success
      ? { title: 'Folder emptied', description: result.message || `All messages in ${name} were deleted.`, type: 'info' }
      : { title: 'Could not empty folder', description: result.message || 'The server did not accept the request.', type: 'error' }
  );
}
