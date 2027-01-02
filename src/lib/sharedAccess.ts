import type { MailActionType } from '@/lib/events/mailActionEvents';
import { getRegisteredFolder } from '@/lib/folders';
import { isSharedFolder } from '@/lib/sharedFolders';
import type { MailFolder } from '@/types';

/** Why a change in a read-only shared mailbox isn't offered. */
export const READ_ONLY_MESSAGE = 'You have read-only access to this shared mailbox.';

/**
 * Actions that change mail, so none is offered in a folder of a shared mailbox
 * shared read only (the server refuses them too). Reading, marking read or
 * unread, replying, copying out and saving still work.
 */
export const WRITE_ACTIONS: ReadonlySet<MailActionType> = new Set<MailActionType>([
  'delete',
  'delete-permanent',
  'archive',
  'move-to',
  'categorize',
  'report-junk',
  'report-phishing',
  'snooze',
  'toggle-flag',
  'toggle-important',
  'set-flag-due',
  'toggle-pin',
]);

const folderOf = (folder: MailFolder | string | null | undefined): MailFolder | undefined =>
  typeof folder === 'string' ? getRegisteredFolder(folder) : folder ?? undefined;

const sharedRights = (folder: MailFolder | undefined): string | undefined =>
  folder && isSharedFolder(folder) ? folder.sharedRights ?? (folder.sharedAccess === 'read' ? 'lrs' : undefined) : undefined;

/** A folder of a shared mailbox this account may only read. Own folders, and unknown rights, are not. */
export function isReadOnlyFolder(folder: MailFolder | string | null | undefined): boolean {
  const found = folderOf(folder);
  return Boolean(found && isSharedFolder(found) && found.sharedAccess === 'read');
}

/** Whether subfolders may be made in it (the k right on a shared folder). */
export function canCreateSubfolder(folder: MailFolder | string | null | undefined): boolean {
  const rights = sharedRights(folderOf(folder));
  return rights === undefined || /[kc]/i.test(rights);
}

/** Whether it may be renamed or deleted (the x right on a shared folder). */
export function canDeleteFolder(folder: MailFolder | string | null | undefined): boolean {
  const rights = sharedRights(folderOf(folder));
  return rights === undefined || /[xd]/i.test(rights);
}
