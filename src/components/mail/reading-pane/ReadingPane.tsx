'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useMailStore, useComposeStore } from '@/stores';
import { getRegisteredFolder } from '@/lib/folders';
import { isDraftMessage } from '@/lib/draftUtils';
import { openDraftForEditing } from '@/lib/openDraft';
import { getUserEmails } from '@/lib/recipientUtils';
import { dispatchMailAction } from '@/lib/events/mailActionEvents';
import { useSession } from '@/components/providers/SessionProvider';
import { ReadingPaneHeader } from './ReadingPaneHeader';
import { ReadingPaneSecurityBanner } from './ReadingPaneSecurityBanner';
import { ReadingPaneAttachments } from './ReadingPaneAttachments';
import { ReadingPaneDraftBanner } from './ReadingPaneDraftBanner';
import { ReadingPaneBanners } from './ReadingPaneBanners';
import { ReadingPaneBody, ReadingPaneEmpty } from './ReadingPaneBody';
import { ReadingPaneHistory } from './ReadingPaneHistory';
import { ReadingPaneSkeleton } from './ReadingPaneSkeleton';
import { MultiSelectReadingPane } from './MultiSelectReadingPane';
import { QuickReplyChips } from './QuickReplyChips';
import { useReadingPaneMessage } from './useReadingPaneMessage';
import { useMessageSecurity } from './useMessageSecurity';
import { useConversationHistory } from './useConversationHistory';
import { useReadingViewControls } from './useReadingViewControls';
import { cn } from '@/lib/utils';

interface ReadingPaneProps {
  activeMailId?: string;
  onBack?: () => void;
}

export function ReadingPane({ activeMailId, onBack }: ReadingPaneProps) {
  const { selectedMailId, selectedIds, selectedFolderId } = useMailStore(
    useShallow((s) => ({ selectedMailId: s.selectedMailId, selectedIds: s.selectedIds, selectedFolderId: s.selectedFolderId }))
  );
  const folderEmailIds = useMailStore(
    useShallow((s) => s.localEmails.filter((m) => m.folderId === s.selectedFolderId).map((e) => e.id))
  );
  const openReply = useComposeStore((s) => s.openReply);
  const openForward = useComposeStore((s) => s.openForward);
  const { account, accounts } = useSession();
  const myEmails = useMemo(() => getUserEmails(account?.email, accounts), [account?.email, accounts]);

  const currentId = activeMailId || selectedMailId;
  const message = useReadingPaneMessage(currentId);
  const { email, bodyHtml, bodyText } = message;
  const security = useMessageSecurity(email?.id, email?.fromAddress, bodyHtml, bodyText);
  const { history, currentKey } = useConversationHistory(email);
  const view = useReadingViewControls(currentKey);

  const [hideHistory, setHideHistory] = useState(false);
  const [canvasLight, setCanvasLight] = useState(false);
  const [isOpeningDraft, setIsOpeningDraft] = useState(false);

  const handleReply = useCallback(() => {
    if (email) openReply(email, false);
  }, [email, openReply]);
  const handleReplyAll = useCallback(() => {
    if (email) openReply(email, true);
  }, [email, openReply]);
  const handleForward = useCallback(() => {
    if (email) openForward(email);
  }, [email, openForward]);
  const handleEditDraft = useCallback(async () => {
    if (!email) return;
    setIsOpeningDraft(true);
    await openDraftForEditing(email);
    setIsOpeningDraft(false);
  }, [email]);
  const handleDelete = useCallback(() => {
    if (!email) return;
    dispatchMailAction({ action: 'delete', targetEmailId: email.id, targetEmail: email });
    onBack?.();
  }, [email, onBack]);
  const handleToggleFlag = useCallback(() => {
    if (email) dispatchMailAction({ action: 'toggle-flag', targetEmailId: email.id, targetEmail: email });
  }, [email]);

  if (selectedIds.length > 1) {
    return (
      <MultiSelectReadingPane
        folderName={getRegisteredFolder(selectedFolderId)?.displayName ?? 'current'}
        folderEmailIds={folderEmailIds}
      />
    );
  }
  if (!email) {
    if (message.isResolving) return <ReadingPaneSkeleton />;
    return <ReadingPaneEmpty notFound={Boolean(currentId)} />;
  }

  return (
    <div
      data-ui="reading-pane"
      className={cn(
        'flex flex-col bg-white dark:bg-canvas text-neutral-900 dark:text-neutral-100 overflow-hidden transition-colors',
        // Focus mode: fill the window, keep a readable column in the middle.
        view.focusMode ? 'fixed inset-0 z-[45] px-[max(0px,calc((100vw-56rem)/2))]' : 'flex-1 h-full'
      )}
    >
      <ReadingPaneHeader
        email={email}
        bodyHtml={bodyHtml}
        bodyText={bodyText}
        zoom={view.zoom}
        onZoom={view.changeZoom}
        focusMode={view.focusMode}
        onToggleFocus={view.toggleFocus}
        onBack={onBack}
        onReply={handleReply}
        onReplyAll={handleReplyAll}
        onForward={handleForward}
        onDelete={handleDelete}
        onToggleFlag={handleToggleFlag}
        onToggleCanvas={() => setCanvasLight((v) => !v)}
      />

      {isDraftMessage(email) && <ReadingPaneDraftBanner isLoading={isOpeningDraft} onEdit={handleEditDraft} />}

      <ReadingPaneSecurityBanner
        isContentAllowed={security.allowImages}
        senderAddress={email.fromAddress}
        trackerCount={security.trackerInfo.count}
        trackerDomains={security.trackerInfo.domains}
        cryptoStatus={security.cryptoStatus}
        hasKnownKey={security.hasKnownKey}
        onShowBlockedContent={security.showBlockedContent}
        onAlwaysTrustSender={security.alwaysTrustSender}
      />

      <ReadingPaneAttachments attachments={email.attachments} folder={email.folderId} uid={email.uid || email.id} />

      <div key={`${email.folderId}|${email.id}`} className="animate-content flex-1 overflow-y-auto">
        <ReadingPaneBanners email={email} bodyHtml={bodyHtml} bodyText={bodyText} myEmails={myEmails} onReply={handleReply} />
        <ReadingPaneBody
          isLoading={message.isBodyLoading}
          hasError={message.bodyError}
          onRetry={message.retryBody}
          bodyHtml={bodyHtml}
          bodyText={bodyText}
          allowExternalImages={security.allowImages}
          canvasLight={canvasLight}
          zoom={view.zoom}
        />
        <QuickReplyChips email={email} />
        <ReadingPaneHistory
          messages={history}
          conversationKey={currentKey}
          hidden={hideHistory}
          onToggle={() => setHideHistory((prev) => !prev)}
          myEmails={myEmails}
          allowExternalImages={security.allowImages}
        />
      </div>
    </div>
  );
}
