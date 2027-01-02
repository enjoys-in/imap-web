'use client';

import React, { useEffect, useRef } from 'react';
import { format } from 'date-fns';
import { useComposeStore, useMailStore, useToastStore } from '@/stores';
import { useOutboxStore } from '@/stores/useOutboxStore';
import { findRegisteredSpecialFolder } from '@/lib/folders';
import { buildOutgoingBodies } from '@/lib/compose/composeBody';
import { getComposePreferences, setComposeIdentity } from '@/lib/compose/composePreferences';
import { useSession } from '@/components/providers/SessionProvider';
import { cn } from '@/lib/utils';
import { ComposeHeader } from './ComposeHeader';
import { ComposeToolbar } from './ComposeToolbar';
import { ComposeFields } from './ComposeFields';
import { ComposeEditor } from './ComposeEditor';
import { MissingAttachmentDialog } from './MissingAttachmentDialog';
import { useComposeDraftSync } from './useComposeDraftSync';
import { useComposeSend } from './useComposeSend';

const TITLES = { new: 'New message', editDraft: 'Edit draft', reply: 'RE:', replyAll: 'RE:', forward: 'FW:' } as const;

export function ComposeModal() {
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isOpen = useComposeStore((s) => s.isOpen);
  const isMinimized = useComposeStore((s) => s.isMinimized);
  const isMaximized = useComposeStore((s) => s.isMaximized);
  const mode = useComposeStore((s) => s.mode);
  const subject = useComposeStore((s) => s.subject);
  const isLoadingOriginal = useComposeStore((s) => Boolean(s.originalLoad));
  const addAttachment = useComposeStore((s) => s.addAttachment);

  const { user, account } = useSession();
  const { handleFocusCapture, handleBlurCapture } = useComposeDraftSync(containerRef);
  const { requestSend, missingAttachmentOpen, sendAnyway, dismissMissingAttachment } = useComposeSend();

  // Non-React compose code (reply seeds, the sent copy) needs to know who is writing.
  const name = user?.display_name || account?.displayName || '';
  const email = user?.email || account?.email || '';
  useEffect(() => {
    setComposeIdentity({ name, email });
  }, [name, email]);

  if (!isOpen) return null;

  const markEdited = () => {
    if (!useComposeStore.getState().edited) useComposeStore.getState().updateFields({ edited: true });
  };

  const isReplyOrForward = mode === 'reply' || mode === 'replyAll' || mode === 'forward';
  const title = mode === 'new' || mode === 'editDraft' ? TITLES[mode] : subject.trim() || TITLES[mode];

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      Array.from(e.target.files).forEach((file) => addAttachment(file));
      e.target.value = '';
    }
    dismissMissingAttachment();
  };

  const handleScheduleSend = async (scheduledTime: Date) => {
    await useComposeStore.getState().originalLoad;
    const s = useComposeStore.getState();
    if (!s.isOpen) return;
    const accountId = useMailStore.getState().selectedAccountId;
    if (s.draftId) {
      useMailStore.getState().deleteEmail(s.draftId, findRegisteredSpecialFolder('Drafts', accountId)?.id);
    }
    const bodies = buildOutgoingBodies(s.body, getComposePreferences());
    useOutboxStore.getState().scheduleMail({
      to: s.to,
      cc: s.cc || undefined,
      bcc: s.bcc || undefined,
      subject: s.subject || '(No subject)',
      bodyText: bodies.bodyText ?? '',
      bodyHtml: bodies.bodyHtml ?? '',
      replyToMessageId: s.inReplyTo,
      scheduledFor: scheduledTime.toISOString(),
    });
    s.close();
    useToastStore.getState().addToast({
      title: 'Email scheduled',
      description: `Queued for ${s.to || 'recipient'} on ${format(scheduledTime, 'EEEE, MMM d, yyyy h:mm a')}. Manage it in Scheduled.`,
      type: 'success',
      duration: 5500,
    });
  };

  return (
    <div
      ref={containerRef}
      onFocusCapture={handleFocusCapture}
      onBlurCapture={handleBlurCapture}
      // Typing, pasting, cutting or dropping anywhere in the window counts as a change.
      onInputCapture={markEdited}
      onPasteCapture={markEdited}
      onCutCapture={markEdited}
      onDropCapture={markEdited}
      className={cn(
        'fixed z-50 transition-all duration-150 flex flex-col shadow-2xl overflow-hidden border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900',
        isMaximized
          ? 'inset-0 md:inset-8 md:rounded-lg'
          : isMinimized
            ? 'bottom-14 md:bottom-0 right-2 md:right-10 w-72 h-9 rounded-t-lg'
            : 'inset-0 md:inset-auto md:bottom-0 md:right-10 md:w-[600px] md:h-[min(620px,calc(100dvh-4rem))] md:rounded-t-lg'
      )}
    >
      <ComposeHeader title={title} />

      {!isMinimized && (
        <>
          <ComposeFields />
          <ComposeEditor />
          <ComposeToolbar
            onSend={() => void requestSend(false)}
            onScheduleSend={(time) => void handleScheduleSend(time)}
            onSendAndArchive={isReplyOrForward ? () => void requestSend(true) : undefined}
            status={isLoadingOriginal ? 'Loading the original message…' : null}
          />
        </>
      )}

      <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFilePicked} />

      {missingAttachmentOpen && (
        <MissingAttachmentDialog
          onSendAnyway={sendAnyway}
          onAttach={() => fileInputRef.current?.click()}
          onClose={dismissMissingAttachment}
        />
      )}
    </div>
  );
}
