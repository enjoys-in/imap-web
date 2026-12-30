'use client';

import React from 'react';
import { Paperclip, Pin, CornerUpLeft, ChevronRight, Check } from '@/components/ui/icons';
import { MailMessage, MailMessageMetadata } from '@/types';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { cn } from '@/lib/utils';
import { VerifiedSenderTick } from '@/components/mail/VerifiedSenderTick';
import { SenderAvatar } from '@/components/mail/SenderAvatar';
import { formatDisplayDate } from '@/lib/dateUtils';
import { MailListItemHoverActions } from './MailListItemHoverActions';
import { MailListItemWideRow } from './MailListItemWideRow';
import { MailRowSwipe } from './MailRowSwipe';
import { MailCategoryChips } from './MailCategoryChips';
import { MailQuickActionChips } from './MailQuickActionChips';
import { ImportantMark } from './ImportantMark';

interface MailListItemProps {
  email: MailMessageMetadata | MailMessage;
  /** Replaces the sender name, e.g. "Alice, Bob, me" for a conversation row. */
  senderLabel?: string;
  isSelected: boolean;
  isChecked: boolean;
  hasAnySelection?: boolean;
  isThread?: boolean;
  isThreadExpanded?: boolean;
  isWideLayout?: boolean;
  cardsRows?: 2 | 3;
  onSelect: (id: string, folderId?: string) => void;
  onToggleCheck: (id: string) => void;
  onToggleFlag: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleRead: (id: string) => void;
  onDelete: (id: string) => void;
  onToggleThreadExpand?: (id: string) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  onMoveMenu: (e: React.MouseEvent) => void;
  onOpen?: (email: MailMessageMetadata | MailMessage) => void;
}

export const MailListItem = React.memo(function MailListItem({
  email, senderLabel, isSelected, isChecked, hasAnySelection = false, isThread, isThreadExpanded = false, isWideLayout = false, cardsRows = 3,
  onSelect, onToggleCheck, onToggleFlag, onTogglePin, onToggleRead, onDelete, onToggleThreadExpand, onContextMenu, onMoveMenu, onOpen,
}: MailListItemProps) {
  const density = useGeneralSettingsStore((s) => s.density || 'comfortable');
  const previewLines = useGeneralSettingsStore((s) => s.previewLines ?? 1);
  const showAvatars = useGeneralSettingsStore((s) => s.showAvatars ?? true);
  const senderProminence = useGeneralSettingsStore((s) => s.senderProminence || 'senderFirst');
  const dateDisplayFormat = useGeneralSettingsStore((s) => s.dateDisplayFormat || 'relative');
  const unreadIndicatorStyle = useGeneralSettingsStore((s) => s.unreadIndicatorStyle || 'dot');

  const isCompact = density === 'compact';
  const effectivePreviewLines = cardsRows === 2 ? 0 : previewLines;
  const dateFormatted = formatDisplayDate(email.date, dateDisplayFormat);
  const hasThread = Boolean(isThread ?? (email.isThread || (email.threadCount && email.threadCount > 1)));
  const senderText = senderLabel || email.fromName || email.fromAddress;

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/plain', email.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const unreadBorder = !email.isRead && unreadIndicatorStyle === 'border' && !isSelected && !isChecked;

  return (
    <MailRowSwipe
      emailId={email.id}
      folderId={email.folderId}
      onToggleRead={onToggleRead}
      onToggleFlag={onToggleFlag}
      onTogglePin={onTogglePin}
      onDelete={onDelete}
    >
      <div
        data-ui="mail-row"
        data-active={isSelected || isChecked ? 'true' : 'false'}
        draggable
        onDragStart={handleDragStart}
        onClick={() => onSelect(email.id, email.folderId)}
        onDoubleClick={onOpen ? () => onOpen(email) : undefined}
        onContextMenu={onContextMenu}
        className={cn(
          'group relative flex items-start gap-2 cursor-pointer border-b transition-colors text-xs border-neutral-200 dark:border-neutral-800/80',
          isCompact ? 'px-2.5 py-1.5' : 'px-3 py-2',
          isChecked
            ? 'bg-accent-soft text-neutral-900 border-l-2 border-accent dark:bg-accent-soft-strong dark:text-white dark:border-l-2 dark:border-accent shadow-xs'
            : isSelected
            ? 'bg-accent-soft text-neutral-900 border-l-2 border-accent dark:bg-active dark:text-white dark:border-l-0 shadow-xs'
            : 'bg-white hover:bg-neutral-100/90 text-neutral-700 dark:bg-canvas dark:hover:bg-hover dark:text-neutral-300',
          unreadBorder && 'border-l-2 border-l-accent',
          email.isPinned && !isSelected && !isChecked && 'bg-neutral-50 dark:bg-elevated'
        )}
      >
        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
          {!email.isRead && unreadIndicatorStyle === 'dot' && !isSelected && !isChecked && (
            <span data-ui="unread-dot" className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
          )}
          {hasThread && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleThreadExpand) onToggleThreadExpand(email.id);
              }}
              className="p-0.5 -ml-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors cursor-pointer rounded"
              title={isThreadExpanded ? 'Collapse conversation' : 'Expand conversation'}
            >
              <ChevronRight className={cn('w-3.5 h-3.5 transition-transform duration-250 ease-in-out', isThreadExpanded && 'rotate-90 text-accent-fg')} />
            </button>
          )}

          {(showAvatars || isChecked || hasAnySelection) && (
            <div onClick={(e) => { e.stopPropagation(); onToggleCheck(email.id); }} className="cursor-pointer">
              {isChecked ? (
                <div className="w-5 h-5 rounded bg-accent flex items-center justify-center text-white shadow-xs">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              ) : hasAnySelection ? (
                <div className="w-5 h-5 rounded border-2 border-neutral-400 dark:border-neutral-500 hover:border-accent flex items-center justify-center" />
              ) : (
                <div className="relative group/check">
                  <SenderAvatar name={email.fromName || email.fromAddress} address={email.fromAddress} folderId={email.folderId} explicitLogo={email.bimiLogoUrl} size={isCompact ? 'sm' : 'md'} />
                  <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover/check:opacity-100 flex items-center justify-center transition-opacity">
                    <div className="w-3.5 h-3.5 rounded border border-white" />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {isWideLayout ? (
          <MailListItemWideRow email={email} senderText={senderText} dateFormatted={dateFormatted} hasThread={hasThread} />
        ) : (
          <>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-1 mb-0.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className={cn(
                    'truncate text-sm',
                    senderProminence === 'senderFirst'
                      ? (!email.isRead ? 'font-bold text-neutral-900 dark:text-white' : 'font-semibold text-neutral-700 dark:text-neutral-200')
                      : (!email.isRead ? 'font-medium text-neutral-700 dark:text-neutral-200' : 'font-normal text-neutral-500 dark:text-neutral-400')
                  )}>
                    {senderProminence === 'senderFirst' ? senderText : (email.subject || '(No subject)')}
                  </span>
                  {senderProminence === 'senderFirst' && <VerifiedSenderTick message={email} />}
                  {hasThread && email.threadCount && email.threadCount > 1 && (
                    <span className="text-[0.625rem] font-semibold px-1.5 py-0.5 rounded-full bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300 shrink-0">
                      {email.threadCount}
                    </span>
                  )}
                </div>
                <span className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 shrink-0 font-medium">{dateFormatted}</span>
              </div>

              <div data-ui="mail-subject-line" className="flex items-center gap-1.5 mb-0.5">
                <span className={cn(
                  'truncate text-sm',
                  senderProminence === 'subjectFirst'
                    ? (!email.isRead ? 'font-bold text-neutral-900 dark:text-white' : 'font-medium text-neutral-700 dark:text-neutral-200')
                    : (!email.isRead ? 'font-semibold text-neutral-900 dark:text-white' : 'text-neutral-600 dark:text-neutral-300')
                )}>
                  {senderProminence === 'senderFirst' ? email.subject : senderText}
                </span>
                <MailQuickActionChips email={email} />
                <MailCategoryChips email={email} />
              </div>

              {effectivePreviewLines > 0 && (
                <p className={cn(
                  'text-[0.6875rem] text-neutral-500 dark:text-neutral-400',
                  effectivePreviewLines === 1 && 'line-clamp-1',
                  effectivePreviewLines === 2 && 'line-clamp-2',
                  effectivePreviewLines === 3 && 'line-clamp-3'
                )}>{email.preview}</p>
              )}
            </div>

            <div className="flex flex-col items-end justify-between self-stretch shrink-0 pt-0.5 pl-1">
              <div className="flex items-center gap-1 text-neutral-400">
                <ImportantMark email={email} />
                {email.isPinned && <Pin className="w-3.5 h-3.5 fill-accent text-accent-fg dark:fill-white dark:text-white rotate-45" />}
                {email.hasAttachments && <Paperclip className="w-3.5 h-3.5 text-neutral-400" />}
                {email.isAnswered && <CornerUpLeft className="w-3.5 h-3.5 text-accent-fg dark:text-accent-fg" />}
              </div>
            </div>
          </>
        )}

        <MailListItemHoverActions
          id={email.id} folderId={email.folderId} onMove={onMoveMenu} isRead={email.isRead} isPinned={email.isPinned} isFlagged={email.isFlagged}
          onToggleRead={onToggleRead} onTogglePin={onTogglePin} onToggleFlag={onToggleFlag} onDelete={onDelete}
        />
      </div>
    </MailRowSwipe>
  );
});
