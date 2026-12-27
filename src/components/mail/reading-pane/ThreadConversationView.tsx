'use client';

import { dispatchMailAction } from '@/lib/events/mailActionEvents';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CornerUpLeft, Send, Trash2 } from '@/components/ui/icons';
import { useMailStore, useComposeStore } from '@/stores';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { emailsApi } from '@/lib/api';
import { ConversationMessageStack } from './ConversationMessageStack';
import { conversationMessageKey, useConversationThread } from './useConversationThread';
import { MailMessage } from '@/types';
import { findRegisteredSpecialFolder, folderSlug, getRegisteredFolder } from '@/lib/folders';
import { getOpenMailSession } from '@/lib/storage/mailSessionStorage';
import { useSession } from '@/components/providers/SessionProvider';
import { getUserEmails } from '@/lib/recipientUtils';

interface ThreadConversationViewProps {
  mailId: string;
}

export function ThreadConversationView({ mailId }: ThreadConversationViewProps) {
  const router = useRouter();
  const { account, accounts, activeAccountIndex } = useSession();
  const myEmails = getUserEmails(account?.email, accounts);
  const localEmails = useMailStore((s) => s.localEmails);
  const selectedFolderId = useMailStore((s) => s.selectedFolderId);
  const setSelectedFolder = useMailStore((s) => s.setSelectedFolder);
  const openReply = useComposeStore((s) => s.openReply);
  const addOrSelectEmail = useMailStore((s) => s.addOrSelectEmail);

  const [quickReplyText, setQuickReplyText] = useState('');
  const [fetchedEmail, setFetchedEmail] = useState<MailMessage | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [hashSlug, setHashSlug] = useState<string>('');

  const targetEmail = localEmails.find((e) => e.id === mailId) || fetchedEmail;

  useEffect(() => {
    const readHash = () => {
      if (typeof window === 'undefined') return;
      const clean = window.location.hash.replace(/^#\/?/, '').trim();
      const first = clean.split('/')[0] || '';
      if (first && !first.startsWith('msg-')) {
        setHashSlug(first);
      }
    };
    readHash();
    window.addEventListener('hashchange', readHash);
    return () => window.removeEventListener('hashchange', readHash);
  }, []);

  const userIndex = Number.isFinite(activeAccountIndex) ? activeAccountIndex : 0;
  const emailFolderId = targetEmail?.folderId;
  const resolvedSlug = (() => {
    if (hashSlug) return hashSlug;
    const emailFolder = emailFolderId ? getRegisteredFolder(emailFolderId) : undefined;
    if (emailFolder) return folderSlug(emailFolder);
    const selectedFolder = selectedFolderId ? getRegisteredFolder(selectedFolderId) : undefined;
    if (selectedFolder) return folderSlug(selectedFolder);
    const session = getOpenMailSession(userIndex);
    if (session?.folderSlug) return session.folderSlug;
    return 'inbox';
  })();

  const backPath = `/mail/u/${userIndex}#${resolvedSlug}`;

  const handleBack = useCallback(
    (e?: React.MouseEvent) => {
      if (e) e.preventDefault();
      const targetFolderId = emailFolderId || selectedFolderId;
      if (targetFolderId) {
        setSelectedFolder(targetFolderId);
      }
      router.push(backPath);
    },
    [emailFolderId, selectedFolderId, setSelectedFolder, router, backPath]
  );
  // Loaded + cached messages right away, then the server's conversation (folder + Sent).
  const conversation = useConversationThread(targetEmail);

  const messageOrder = useGeneralSettingsStore((s) => s.messageOrder);
  const showDeletedItems = useGeneralSettingsStore((s) => s.showDeletedItems);

  const activeThread = useMemo(() => {
    const filtered = conversation.messages.filter((m) => {
      const trashId = findRegisteredSpecialFolder('Trash', m.accountId)?.id;
      if (!showDeletedItems && ((trashId && m.folderId === trashId) || (m as { isDeleted?: boolean }).isDeleted)) return false;
      return true;
    });
    return filtered.sort((a, b) => {
      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      return messageOrder === 'newestOnTop' ? timeB - timeA : timeA - timeB;
    });
  }, [conversation.messages, messageOrder, showDeletedItems]);

  useEffect(() => {
    if (!targetEmail && mailId) {
      setIsSearching(true);
      emailsApi.getEmailById(mailId).then((found) => {
        setIsSearching(false);
        if (found) {
          setFetchedEmail(found);
          addOrSelectEmail(found);
        }
      });
    }
  }, [targetEmail, mailId, addOrSelectEmail]);

  const handleQuickSend = () => {
    if (!quickReplyText.trim() || !targetEmail) return;
    openReply(targetEmail, false, quickReplyText.trim());
    setQuickReplyText('');
  };

  if (!targetEmail) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-neutral-400">
        <p>{isSearching ? 'Loading conversation thread...' : 'Email message not found.'}</p>
        <Link href={backPath} prefetch={false} onClick={handleBack} className="px-3 py-1.5 rounded bg-accent text-white text-xs mt-3">
          Return to mailbox
        </Link>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-neutral-900 overflow-y-auto">
      <div className="p-3 md:p-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between sticky top-0 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xs z-20">
        <div className="flex items-center gap-3 min-w-0">
          <Link href={backPath} prefetch={false} onClick={handleBack} className="p-1 hover:bg-neutral-100 dark:hover:bg-hover rounded text-neutral-600 dark:text-neutral-300" title="Back to mailbox">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-base font-bold text-neutral-900 dark:text-neutral-100 truncate max-w-xl">{targetEmail.subject}</h1>
            <span className="text-[0.6875rem] text-neutral-500">{activeThread.length || 1} {activeThread.length === 1 ? 'message' : 'messages'} in conversation</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => openReply(targetEmail, false)} className="p-1.5 hover:bg-neutral-100 dark:hover:bg-hover rounded text-neutral-600 dark:text-neutral-300 cursor-pointer" title="Reply"><CornerUpLeft className="w-4 h-4" /></button>
          <button onClick={() => dispatchMailAction({ action: 'delete', targetEmailId: targetEmail.id, targetEmail })} className="p-1.5 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 rounded text-neutral-600 dark:text-neutral-300 cursor-pointer" title="Delete thread"><Trash2 className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="p-4 space-y-3 max-w-4xl w-full mx-auto">
        <ConversationMessageStack
          key={targetEmail.id}
          messages={activeThread.length > 0 ? activeThread : [targetEmail]}
          myEmails={myEmails}
          allowExternalImages
          defaultExpandedKeys={[conversationMessageKey(targetEmail)]}
          title="Messages in conversation"
        />

        <div className="p-3 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-neutral-900 space-y-2 mt-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs text-neutral-500 font-medium">
            <CornerUpLeft className="w-3.5 h-3.5" />
            <span>Reply to {targetEmail.fromName || targetEmail.fromAddress}</span>
          </div>
          <textarea value={quickReplyText} onChange={(e) => setQuickReplyText(e.target.value)} placeholder="Write a quick reply..." rows={3} className="w-full text-xs p-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-transparent focus:outline-none focus:ring-1 focus:ring-accent" />
          <div className="flex justify-end">
            <button onClick={handleQuickSend} className="h-7 px-3 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded flex items-center gap-1.5 transition-colors cursor-pointer">
              <Send className="w-3.5 h-3.5" />
              <span>Send reply</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
