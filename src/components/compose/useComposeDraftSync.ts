'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useComposeStore } from '@/stores/useComposeStore';
import { useMailStore } from '@/stores/useMailStore';
import { invalidateFolderSync } from '@/lib/idb/mailCacheDb';
import { emailsApi } from '@/lib/api';
import { findRegisteredSpecialFolder } from '@/lib/folders';
import { toOutgoingAttachments } from '@/lib/attachmentFiles';
import { useSession } from '@/components/providers/SessionProvider';
import { buildDraftBodies, isBodyEmpty } from '@/lib/compose/composeBody';
import { useComposePreferences } from '@/lib/compose/composePreferences';
import { MailMessage } from '@/types';

export function useComposeDraftSync(containerRef: React.RefObject<HTMLDivElement | null>) {
  const {
    isOpen, mode, to, cc, bcc, subject, body, attachments,
    inReplyTo, references, threadId, draftId, draftStatus, edited,
    updateFields,
  } = useComposeStore();
  const { user, account } = useSession();
  const autoSaveMinutes = useComposePreferences().autoSaveEveryMinutes;

  const isFocusedRef = useRef(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedHashRef = useRef('');
  const prevAttachmentsCountRef = useRef(attachments.length);

  const getHash = useCallback(() => {
    return [to, cc, bcc, subject, body, attachments.map((a) => `${a.name}-${a.size}`).join(',')].join(':::');
  }, [to, cc, bcc, subject, body, attachments]);

  // Nothing is saved until the writer changes something: a new window holding only
  // the signature, or a reply holding only the quote, is discarded on close.
  const hasContent = useCallback(() => {
    if (!edited) return false;
    return Boolean(to.trim() || subject.trim() || !isBodyEmpty(body) || attachments.length > 0);
  }, [edited, to, subject, body, attachments]);

  const hashSeededRef = useRef(false);
  useEffect(() => {
    if (!isOpen) {
      hashSeededRef.current = false;
      return;
    }
    if (hashSeededRef.current) return;
    hashSeededRef.current = true;
    prevAttachmentsCountRef.current = attachments.length;
    lastSavedHashRef.current = mode === 'editDraft' && draftId ? getHash() : '';
  }, [isOpen, mode, draftId, attachments.length, getHash]);

  const clearTimers = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
  }, []);

  const saveDraft = useCallback(async (isImmediateAttachment = false) => {
    clearTimers();
    if (!hasContent()) return;

    updateFields({ draftStatus: 'saving' });
    const isReplyOrForward = mode === 'reply' || mode === 'replyAll' || mode === 'forward';
    const currentDraftId = draftId || `draft-${Date.now()}`;
    const { bodyText, bodyHtml } = buildDraftBodies(body);

    const accountId = useMailStore.getState().selectedAccountId;
    const draftMsg: MailMessage = {
      id: currentDraftId,
      folderId: findRegisteredSpecialFolder('Drafts', accountId)?.id ?? '',
      accountId,
      uid: Math.floor(Math.random() * 10000),
      threadId: isReplyOrForward && threadId ? threadId : `draft-thread-${Date.now()}`,
      inReplyTo,
      references,
      subject: subject.trim() || '(No subject)',
      fromName: user?.display_name || account?.displayName || '',
      fromAddress: user?.email || account?.email || '',
      to: to.trim() || '',
      cc: cc.trim() || undefined,
      bcc: bcc.trim() || undefined,
      date: new Date().toISOString(),
      size: bodyHtml.length + bodyText.length + attachments.reduce((acc, a) => acc + a.size, 0) + 512,
      preview: bodyText ? bodyText.replace(/\s+/g, ' ').slice(0, 80) : '(Draft message)',
      bodyText,
      bodyHtml,
      isRead: true,
      isFlagged: false,
      isPinned: false,
      isAnswered: false,
      isForwarded: false,
      isDraft: true,
      isThread: Boolean(isReplyOrForward && threadId),
      conversationType: isReplyOrForward && threadId ? 'thread' : 'single',
      hasAttachments: attachments.length > 0,
      hasCalendar: false,
      isBodyDownloaded: true,
    };

    // 1. Optimistic local mail store
    const { localEmails } = useMailStore.getState();
    const existingIndex = localEmails.findIndex((e) => e.id === currentDraftId);
    if (existingIndex >= 0) {
      const updated = [...localEmails];
      updated[existingIndex] = draftMsg;
      useMailStore.setState({ localEmails: updated });
    } else {
      useMailStore.setState({ localEmails: [draftMsg, ...localEmails] });
    }

    // 2. Offline IDB cache
    if (draftMsg.folderId) void invalidateFolderSync(draftMsg.folderId);

    let savedId = currentDraftId;
    // 3. Backend IMAP/REST Sync
    try {
      const res = await emailsApi.saveDraft({
        id: currentDraftId,
        to: to.trim(),
        cc: cc.trim(),
        bcc: bcc.trim(),
        subject: subject.trim(),
        bodyText,
        bodyHtml,
        attachments: await toOutgoingAttachments(attachments),
        replyToMessageId: inReplyTo,
        references,
      });
      // The server replaces the previous version itself (PUT /drafts/:uid).
      savedId = res?.id ?? currentDraftId;
    } catch (err) {
      console.warn('[Draft sync error, persisted locally]', err);
    }

    lastSavedHashRef.current = getHash();
    updateFields({
      draftId: savedId,
      draftStatus: 'saved',
      lastSavedTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
  }, [hasContent, clearTimers, updateFields, mode, draftId, threadId, inReplyTo, references, subject, to, cc, bcc, body, attachments, getHash, user, account]);

  // Handle focus/blur events on compose modal container
  const handleFocusCapture = useCallback(() => {
    isFocusedRef.current = true;
    clearTimers();
    if (draftStatus === 'countdown') {
      updateFields({ draftStatus: draftId ? 'saved' : 'idle', draftCountdown: 3 });
    }
  }, [clearTimers, draftStatus, draftId, updateFields]);

  const handleBlurCapture = useCallback((e: React.FocusEvent<HTMLDivElement>) => {
    if (containerRef.current && e.relatedTarget && containerRef.current.contains(e.relatedTarget as Node)) {
      return; // Still focused inside compose modal
    }
    if (useComposeStore.getState().isAttaching) {
      return; // Attaching file dialog is active
    }

    isFocusedRef.current = false;
    if (!hasContent() || getHash() === lastSavedHashRef.current) {
      return;
    }

    clearTimers();
    updateFields({ draftStatus: 'countdown', draftCountdown: 3 });

    let count = 3;
    intervalRef.current = setInterval(() => {
      count -= 1;
      updateFields({ draftCountdown: count });
      if (count <= 0 && intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }, 1000);

    timerRef.current = setTimeout(() => {
      clearTimers();
      if (!isFocusedRef.current) {
        saveDraft(false);
      }
    }, 3000);
  }, [containerRef, hasContent, getHash, clearTimers, updateFields, saveDraft]);

  // "but in case of upload or attach then case diffrent" -> immediate save on attachment added
  useEffect(() => {
    if (!isOpen) return;
    if (attachments.length > prevAttachmentsCountRef.current) {
      prevAttachmentsCountRef.current = attachments.length;
      saveDraft(true);
    } else {
      prevAttachmentsCountRef.current = attachments.length;
    }
  }, [attachments.length, isOpen, saveDraft]);

  // Composition > "Save drafts automatically": periodic save while the window is open.
  const autoSaveRef = useRef<() => void>(() => {});
  useEffect(() => {
    autoSaveRef.current = () => {
      if (hasContent() && getHash() !== lastSavedHashRef.current) void saveDraft(false);
    };
  }, [hasContent, getHash, saveDraft]);
  useEffect(() => {
    if (!isOpen || autoSaveMinutes <= 0) return;
    const id = setInterval(() => autoSaveRef.current(), autoSaveMinutes * 60_000);
    return () => clearInterval(id);
  }, [isOpen, autoSaveMinutes]);

  // Cleanup on unmount or modal close
  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  return {
    handleFocusCapture,
    handleBlurCapture,
    saveDraft,
  };
}
