import { emailsApi } from '@/lib/api';
import { findRegisteredFolderByPath, findRegisteredSpecialFolder, getRegisteredFolder } from '@/lib/folders';
import { invalidateFolderSync } from '@/lib/idb/mailCacheDb';
import { useFolderStore } from '@/stores/useFolderStore';
import { useMailStore } from '@/stores/useMailStore';
import type { MailFolder, MailMessageMetadata } from '@/types';
import { REMOVING_ACTIONS, type RuleAction } from './ruleTypes';

/**
 * Runs filter actions (rules, junk, screener, muted threads) against the
 * server with the existing move/flag APIs, then updates the local list.
 */

export type FilterMessage = Pick<MailMessageMetadata, 'id' | 'folderId' | 'accountId'>;

function targetFolder(action: RuleAction, accountId: string): MailFolder | undefined {
  switch (action.type) {
    case 'archive':
      return findRegisteredSpecialFolder('Archive', accountId || undefined);
    case 'junk':
      return findRegisteredSpecialFolder('Junk', accountId || undefined);
    case 'move':
      return getRegisteredFolder(action.folderId) ?? findRegisteredFolderByPath(action.folderId ?? '', accountId || undefined);
    default:
      return undefined;
  }
}

async function setFlag(message: FilterMessage, patch: { isRead?: boolean; isFlagged?: boolean }): Promise<void> {
  const res =
    patch.isRead !== undefined
      ? await emailsApi.bulkMarkAsRead([message.id], patch.isRead, message.folderId)
      : await emailsApi.bulkToggleFlag([message.id], Boolean(patch.isFlagged), message.folderId);
  if (res) useMailStore.getState().applyMessageFlags(message.folderId, message.id, patch);
}

/** Moves (or trashes) a message; true when the server accepted it. */
async function removeFromFolder(message: FilterMessage, action: RuleAction): Promise<boolean> {
  if (action.type === 'delete') {
    const res = await emailsApi.bulkDeleteEmails([message.id], message.folderId);
    if (!res) return false;
    const trash = findRegisteredSpecialFolder('Trash', message.accountId || undefined);
    if (trash) void invalidateFolderSync(trash.id);
  } else {
    const target = targetFolder(action, message.accountId);
    if (!target || target.id === message.folderId) return false;
    const res = await emailsApi.bulkMoveEmails([message.id], target.id, message.folderId);
    if (!res) return false;
    void invalidateFolderSync(target.id);
  }
  useMailStore.getState().removeEmailFromFolder(message.folderId, message.id);
  return true;
}

/**
 * Flags first (the message keeps its UID in this folder), then the first
 * action that moves it. Returns true when the message left the folder.
 */
export async function runFilterActions(message: FilterMessage, actions: readonly RuleAction[]): Promise<boolean> {
  for (const action of actions) {
    try {
      if (action.type === 'markRead') await setFlag(message, { isRead: true });
      if (action.type === 'flag') await setFlag(message, { isFlagged: true });
    } catch {
      // A failed flag does not stop the rest.
    }
  }
  const removing = actions.find((a) => REMOVING_ACTIONS.has(a.type));
  if (!removing) return false;
  try {
    return await removeFromFolder(message, removing);
  } catch {
    return false;
  }
}

/** Refreshes folder counts once after a batch of filter actions. */
export function refreshCountsAfterFiltering(): void {
  const { selectedAccountId, selectedFolderId } = useMailStore.getState();
  useFolderStore.getState().syncFoldersSoon(selectedAccountId, selectedFolderId);
}
