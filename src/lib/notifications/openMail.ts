import { getAccountMailPath } from '@/lib/accountRouter';
import { activeSessionIndex } from '@/lib/accounts/switchAccount';
import { findRegisteredFolderByPath, folderSlug } from '@/lib/folders';
import { useMailStore } from '@/stores/useMailStore';

/** Opens the message a notification is about, or its folder when the notification names none. */
export function openMailFromNotification(path: string, uid: number | undefined, navigate: (href: string) => void): void {
  const folder = findRegisteredFolderByPath(path, useMailStore.getState().selectedAccountId);
  const mailId = uid ? `msg-${uid}` : null;
  const href = getAccountMailPath(activeSessionIndex(), folder ? folderSlug(folder) : 'inbox', mailId);
  // The mail page follows its hash, which client-side navigation does not announce.
  if (window.location.pathname.startsWith('/mail/u/')) window.location.hash = href.slice(href.indexOf('#'));
  else navigate(href);
}
