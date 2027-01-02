'use client';

import { useCallback, useEffect, useState } from 'react';
import { useComposeStore } from '@/stores/useComposeStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useUndoSendStore, type ComposeSnapshot } from '@/stores/useUndoSendStore';
import { useAlertStore } from '@/stores/useAlertStore';
import { useToastStore } from '@/stores/useToastStore';
import { shouldWarnMissingAttachment } from '@/lib/attachmentDetector';
import { getComposePreferences } from '@/lib/compose/composePreferences';
import { deliverMessage } from '@/lib/compose/sendMessage';
import { dispatchMailAction } from '@/lib/events/mailActionEvents';
import { trackSentFollowUp } from '@/lib/followUps';

function snapshotCompose(): ComposeSnapshot {
  const s = useComposeStore.getState();
  return {
    mode: s.mode,
    from: s.from,
    to: s.to,
    cc: s.cc,
    bcc: s.bcc,
    subject: s.subject,
    body: s.body,
    attachments: s.attachments,
    originalMessageId: s.originalMessageId,
    replyTarget: s.replyTarget,
    inReplyTo: s.inReplyTo,
    references: s.references,
    threadId: s.threadId,
    draftId: s.draftId,
    remindNoReplyDays: s.remindNoReplyDays,
  };
}

/**
 * Send flow for the compose window: recipient check, missing-attachment
 * warning, Ctrl+Enter confirmation, then the undo-send countdown
 * (Settings > Compose) before `deliverMessage` sends it.
 */
export function useComposeSend() {
  const isOpen = useComposeStore((s) => s.isOpen);
  /** Set while the missing-attachment warning is open; holds the pending "and archive" choice. */
  const [missingAttachment, setMissingAttachment] = useState<{ archive: boolean } | null>(null);

  const executeSend = useCallback((archive: boolean) => {
    const snapshot = snapshotCompose();
    const prefs = getComposePreferences();
    useComposeStore.getState().close();
    const commit = () => {
      if (archive && snapshot.originalMessageId) {
        dispatchMailAction({ action: 'archive', targetEmailId: snapshot.originalMessageId });
      }
      void deliverMessage(snapshot, prefs).then((sent) => {
        if (sent?.messageId && snapshot.remindNoReplyDays) trackSentFollowUp(snapshot, sent.messageId);
      });
    };
    const delay = useGeneralSettingsStore.getState().undoSendDelaySeconds;
    useUndoSendStore
      .getState()
      .startPendingSend({ id: `pending-${Date.now()}`, subject: snapshot.subject, compose: snapshot }, commit, delay);
  }, []);

  const sendChecked = useCallback(
    async (archive: boolean) => {
      await useComposeStore.getState().originalLoad;
      if (!useComposeStore.getState().isOpen) return;
      const { to, subject, body, attachments } = useComposeStore.getState();
      if (!to.trim()) {
        useToastStore.getState().addToast({ title: 'Add a recipient', description: 'The To line is empty.', type: 'warning' });
        return;
      }
      const prefs = getComposePreferences();
      if (
        prefs.checkMissingAttachments &&
        shouldWarnMissingAttachment(subject, body, attachments.length, prefs.missingAttachmentKeywords)
      ) {
        setMissingAttachment({ archive });
        return;
      }
      executeSend(archive);
    },
    [executeSend]
  );

  /** Send (optionally archiving the original); `viaKeyboard` applies the Ctrl+Enter confirmation. */
  const requestSend = useCallback(
    async (archive = false, viaKeyboard = false) => {
      if (viaKeyboard && getComposePreferences().confirmKeyboardSend) {
        const ok = await useAlertStore.getState().showConfirm({
          title: 'Send this message?',
          description: 'You pressed Ctrl+Enter. You can turn this check off in the account’s Composition settings.',
          confirmText: 'Send',
          cancelText: 'Keep editing',
        });
        if (!ok) return;
      }
      await sendChecked(archive);
    },
    [sendChecked]
  );

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        const canArchive = ['reply', 'replyAll', 'forward'].includes(useComposeStore.getState().mode);
        void requestSend(e.shiftKey && canArchive, true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, requestSend]);

  const sendAnyway = useCallback(() => {
    const pending = missingAttachment;
    setMissingAttachment(null);
    if (pending) executeSend(pending.archive);
  }, [missingAttachment, executeSend]);

  return {
    requestSend,
    missingAttachmentOpen: missingAttachment !== null,
    sendAnyway,
    dismissMissingAttachment: () => setMissingAttachment(null),
  };
}
