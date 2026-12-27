'use client';

import { useEffect, useCallback, useRef } from 'react';
import { useMailStore } from '@/stores';
import { findFolderBySlug, findSpecialFolder, folderSlug as toFolderSlug } from '@/lib/folders';
import { emailsApi } from '@/lib/api';
import { saveOpenMailSession } from '@/lib/storage/mailSessionStorage';
import type { MailFolder } from '@/types';
import { isUnifiedInboxHash } from '@/lib/accounts/unifiedInbox';

export function parseMailHash(rawHash: string) {
  const clean = rawHash.replace(/^#\/?/, '').trim();
  if (!clean) return { folderSlug: 'inbox', mailId: null };
  const parts = clean.split('/').map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return { folderSlug: 'inbox', mailId: null };
  if (parts.length >= 2) return { folderSlug: parts[0], mailId: parts[1] };
  if (parts[0].startsWith('msg-')) return { folderSlug: 'inbox', mailId: parts[0] };
  return { folderSlug: parts[0], mailId: null };
}

export function useMailClientHashSync(parsedUserIndex: number, folders: MailFolder[] | undefined) {
  const setSelectedFolder = useMailStore((s) => s.setSelectedFolder);
  const setSelectedMail = useMailStore((s) => s.setSelectedMail);
  const addOrSelectEmail = useMailStore((s) => s.addOrSelectEmail);

  const foldersRef = useRef(folders);
  useEffect(() => {
    foldersRef.current = folders;
  }, [folders]);
  const folderSetKey = folders?.length ? folders[0].accountId : '';

  const syncFromHash = useCallback(async () => {
    const list = foldersRef.current;
    if (typeof window === 'undefined' || !list?.length) return;

    // All Inboxes is drawn by MailClientView; leave its hash alone.
    if (isUnifiedInboxHash(window.location.hash)) return;

    const inbox = findSpecialFolder(list, 'Inbox') ?? list[0];
    const clean = window.location.hash.replace(/^#\/?/, '').trim();

    if (!clean) {
      // Preserve the currently selected folder instead of resetting to Inbox if a soft nav dropped the hash.
      const currentSelectedId = useMailStore.getState().selectedFolderId;
      const fallbackFolder = (currentSelectedId ? list.find((f) => f.id === currentSelectedId) : undefined) ?? inbox;
      const slug = toFolderSlug(fallbackFolder);
      setSelectedFolder(fallbackFolder.id);
      setSelectedMail(null);
      saveOpenMailSession(parsedUserIndex, fallbackFolder.id, slug, null);
      if (window.location.hash !== `#${slug}`) {
        window.history.replaceState(null, '', `/mail/u/${parsedUserIndex}#${slug}`);
      }
      return;
    }

    const { folderSlug: hashSlug, mailId } = parseMailHash(window.location.hash);
    const folder = findFolderBySlug(list, hashSlug) ?? inbox;
    const slug = toFolderSlug(folder);
    setSelectedFolder(folder.id);

    if (mailId) {
      const exists = useMailStore.getState().localEmails.some((e) => e.id === mailId && e.folderId === folder.id);
      if (exists) {
        setSelectedMail(mailId, folder.id);
        saveOpenMailSession(parsedUserIndex, folder.id, slug, mailId);
      } else {
        const fetched = await emailsApi.getEmailById(mailId, folder.id);
        if (fetched) {
          addOrSelectEmail(fetched);
          saveOpenMailSession(parsedUserIndex, folder.id, slug, mailId);
        } else {
          window.history.replaceState(null, '', `/mail/u/${parsedUserIndex}#${slug}`);
          setSelectedMail(null);
          saveOpenMailSession(parsedUserIndex, folder.id, slug, null);
        }
      }
    } else {
      setSelectedMail(null);
      saveOpenMailSession(parsedUserIndex, folder.id, slug, null);
      if (window.location.hash !== `#${slug}`) {
        window.history.replaceState(null, '', `/mail/u/${parsedUserIndex}#${slug}`);
      }
    }
  }, [parsedUserIndex, setSelectedFolder, setSelectedMail, addOrSelectEmail]);

  useEffect(() => {
    if (!folderSetKey) return;
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [folderSetKey, syncFromHash]);
}
