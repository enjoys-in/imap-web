import { getRegisteredFolder, listRegisteredFolders } from '@/lib/folders';
import { isSharedFolder, sharedMailboxOf, splitSharedFolders } from '@/lib/sharedFolders';

/**
 * Who a message goes out as: one of the accounts signed in here, or a mailbox
 * shared with the active one (sent through it, as that mailbox). Unset: the active account.
 */
export interface ComposeFrom {
  /** The signed-in account (`acc-<id>`) that sends it. */
  accountId: string;
  /** A shared mailbox's address, when it goes out as that mailbox. */
  sharedAddress?: string;
}

/**
 * The From of a reply or forward: the shared mailbox the original is in, when
 * this account may write to it; otherwise unset (the active account).
 */
export function defaultFromForFolder(folderId?: string | null): ComposeFrom | undefined {
  const folder = getRegisteredFolder(folderId);
  if (!folder || !isSharedFolder(folder)) return undefined;
  const { mailboxes } = splitSharedFolders(listRegisteredFolders(folder.accountId));
  const mailbox = sharedMailboxOf(folder, mailboxes);
  return mailbox?.access === 'write' ? { accountId: folder.accountId, sharedAddress: mailbox.name } : undefined;
}
