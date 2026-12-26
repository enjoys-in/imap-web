import { useAlertStore, useMailStore, useToastStore } from '@/stores';
import { getRegisteredFolder } from '@/lib/folders';
import type { MailActionEventDetail } from '@/lib/events/mailActionEvents';
import type { MailMessageMetadata } from '@/types';
import { getSpecialFolder } from './mailActionFolders';
import { offerUndo } from './mailActionUndo';

/** Bulk deletes and moves at or above this size ask for confirmation first. */
export const BULK_CONFIRM_THRESHOLD = 20;

export interface ActionTargets {
  ids: string[];
  /** True when the ids are the list selection (bulk store actions apply). */
  fromSelection: boolean;
  /** The explicit target row, for messages not in the loaded list (e.g. search results). */
  known?: MailMessageMetadata;
}

/** Which messages an action applies to: explicit target, then selection, then the open message. */
export function resolveTargets(detail: MailActionEventDetail, activeEmailId: string | null): ActionTargets {
  const { selectedIds } = useMailStore.getState();
  if (detail.targetEmailId) {
    const known = detail.targetEmail?.id === detail.targetEmailId ? (detail.targetEmail as MailMessageMetadata) : undefined;
    return { ids: [detail.targetEmailId], fromSelection: false, known };
  }
  if (selectedIds.length > 0) return { ids: [...selectedIds], fromSelection: true };
  return { ids: activeEmailId ? [activeEmailId] : [], fromSelection: false };
}

function rowsFor({ ids, known }: ActionTargets): MailMessageMetadata[] {
  const wanted = new Set(ids);
  const rows = useMailStore.getState().localEmails.filter((m) => wanted.has(m.id));
  return rows.length === 0 && known ? [known] : rows;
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
  const { ids, fromSelection } = targets;
  if (ids.length === 0) return;
  if (!(await confirmBulk(ids.length, options.verb, options.folderName))) return;

  const rows = rowsFor(targets);
  const store = useMailStore.getState();
  if (fromSelection) {
    store.selectAllIds(ids);
    store.bulkMoveToFolder(options.folderId);
  } else {
    ids.forEach((id) => store.moveEmailToFolder(id, options.folderId));
  }
  const description = ids.length === 1 ? `Moved to ${options.folderName}` : `${plural(ids.length)} moved to ${options.folderName}`;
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
  const { ids, fromSelection } = targets;
  if (ids.length === 0) return;
  const rows = rowsFor(targets);
  const trash = getSpecialFolder('Trash');
  const intoTrash =
    !options.permanent && Boolean(trash) && rows.length > 0 && rows.every((m) => m.folderId !== trash?.id);
  const ok = intoTrash
    ? await confirmBulk(ids.length, 'Delete', trash?.displayName)
    : await confirmPermanent(ids.length);
  if (!ok) return;

  const deleteOptions = { permanent: Boolean(options.permanent) };
  const store = useMailStore.getState();
  if (fromSelection) {
    store.selectAllIds(ids);
    store.bulkDelete(deleteOptions);
  } else {
    ids.forEach((id) => store.deleteEmail(id, undefined, deleteOptions));
  }

  const description = ids.length === 1 ? 'Conversation deleted' : `${plural(ids.length, 'conversation')} deleted`;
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
