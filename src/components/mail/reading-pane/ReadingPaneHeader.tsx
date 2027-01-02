'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Bookmark, CornerUpLeft, ReplyAll, CornerUpRight, LayoutGrid, ChevronDown, ChevronUp, Printer, Flag, Trash2, Download,
  CalendarPlus, FileText, Sun, Moon, CheckSquare, Maximize2, Minimize2, ZoomIn, ZoomOut, Hourglass, BellOff, ShieldCheck,
} from '@/components/ui/icons';
import { formatFullDateTime } from '@/lib/dateUtils';
import { dispatchMailAction } from '@/lib/events/mailActionEvents';
import { isReadOnlyFolder } from '@/lib/sharedAccess';
import { isImportant } from '@/lib/important';
import { openMessageInspector } from '@/stores/useMessageInspectorStore';
import { MailMessage, MailMessageMetadata } from '@/types';
import { SenderAvatar } from '@/components/mail/SenderAvatar';
import { getRegisteredFolder, folderSlug } from '@/lib/folders';
import { ProfileCardModal, ProfileContactData } from '@/components/profile/ProfileCardModal';
import { useToastStore } from '@/stores/useToastStore';
import { useRightAppsStore } from '@/stores/useRightAppsStore';
import { useContactsStore } from '@/stores/useContactsStore';
import { exportMessageAsEml } from '@/hooks/mailActionMessageTools';
import { useSession } from '@/components/providers/SessionProvider';
import { formatRecipientsWithYou, getUserEmails } from '@/lib/recipientUtils';
import { ReadingPaneHeaderDetails } from './ReadingPaneHeaderDetails';
import { ReadingPaneMoreMenu, type MoreMenuItem } from './ReadingPaneMoreMenu';
import { useEmailToEvent } from './useEmailToEvent';
import { useMessageFollowUp } from './useMessageFollowUp';
import { SnoozeMenu } from '../SnoozeMenu';
import { VerifiedSenderTick } from '../VerifiedSenderTick';

const ICON_BUTTON = 'p-1.5 hover:bg-neutral-100 dark:hover:bg-hover rounded transition-colors cursor-pointer';

interface ReadingPaneHeaderProps {
  email: MailMessage | MailMessageMetadata;
  bodyHtml?: string;
  bodyText?: string;
  onBack?: () => void;
  onReply: () => void;
  onReplyAll: () => void;
  onForward: () => void;
  onDelete: () => void;
  onToggleFlag: () => void;
  isCanvasDark?: boolean;
  onToggleCanvas?: () => void;
  zoom: number;
  onZoom: (delta: number) => void;
  focusMode: boolean;
  onToggleFocus: () => void;
}

export function ReadingPaneHeader({
  email, bodyHtml, bodyText, onReply, onReplyAll, onForward, onDelete, onToggleFlag, isCanvasDark = false, onToggleCanvas,
  zoom, onZoom, focusMode, onToggleFocus,
}: ReadingPaneHeaderProps) {
  const { account, accounts } = useSession();
  const myEmails = getUserEmails(account?.email, accounts);
  const [isHeaderExpanded, setIsHeaderExpanded] = useState(false);
  const [profileContact, setProfileContact] = useState<ProfileContactData | null>(null);
  const contacts = useContactsStore((s) => s.contacts);
  const addToast = useToastStore((s) => s.addToast);
  const toEvent = useEmailToEvent(email);
  const followUp = useMessageFollowUp(email, myEmails);

  const formattedDate = formatFullDateTime(email.date);
  const senderName = email.fromName || email.fromAddress;
  const messageFolder = getRegisteredFolder(email.folderId);
  const openInWindowSlug = messageFolder ? folderSlug(messageFolder) : 'inbox';

  const createTask = () => {
    const title = `Follow up: ${email.subject || '(No subject)'}`;
    useRightAppsStore.getState().addTodo(title, new Date().toISOString().slice(0, 10));
    addToast({ title: 'Task created', description: `Added "${title}" to To Do (due today).`, type: 'success' });
  };

  const takeNotes = () => {
    const content = `Date: ${formattedDate}\nFrom: ${senderName} <${email.fromAddress}>\nSubject: ${email.subject || ''}\n\n${email.preview || ''}\n`;
    useRightAppsStore.getState().addNote(`Notes: ${email.subject || 'Email'}`, content, 'blue');
    addToast({ title: 'Note created', description: 'Saved to the Notes panel.', type: 'success' });
  };

  const openProfile = (name: string, address: string) => {
    const known = contacts.find((c) => c.email?.toLowerCase() === address.toLowerCase());
    setProfileContact({ name: known?.name || name, email: address, phone: known?.phone, company: known?.company, bimiLogoUrl: email.bimiLogoUrl, folderId: email.folderId });
  };

  // A read-only shared mailbox offers no change to the message.
  const readOnly = isReadOnlyFolder(email.folderId);
  const menuItems: MoreMenuItem[] = [
    // Phones keep only the main actions in the header; these move into the menu there.
    { id: 'zoom-out', label: 'Smaller text', icon: ZoomOut, onSelect: () => onZoom(-0.1), hidden: zoom <= 0.8, mobileOnly: true },
    { id: 'zoom-in', label: `Larger text (${Math.round(zoom * 100)}%)`, icon: ZoomIn, onSelect: () => onZoom(0.1), hidden: zoom >= 1.6, mobileOnly: true },
    ...(onToggleCanvas
      ? [{ id: 'canvas', label: isCanvasDark ? 'Show email on light' : 'Show email on dark', icon: isCanvasDark ? Sun : Moon, onSelect: onToggleCanvas, mobileOnly: true }]
      : []),
    { id: 'reply-all', label: 'Reply all', icon: ReplyAll, onSelect: onReplyAll, mobileOnly: true },
    { id: 'event', label: 'Create event from email', icon: CalendarPlus, onSelect: toEvent.open },
    { id: 'task', label: 'Create To Do task', icon: CheckSquare, onSelect: createTask },
    { id: 'notes', label: 'Take notes', icon: FileText, onSelect: takeNotes },
    { id: 'remind', label: 'Remind me if no reply in 3 days', icon: Hourglass, onSelect: () => followUp.remind(3), hidden: !followUp.available || followUp.isTracked, divider: true },
    { id: 'stop-remind', label: 'Stop waiting for a reply', icon: BellOff, onSelect: followUp.stop, hidden: !followUp.isTracked, divider: true },
    { id: 'source', label: 'View headers & authentication', icon: ShieldCheck, onSelect: () => openMessageInspector(email), divider: true },
    { id: 'eml', label: 'Download (.eml)', icon: Download, onSelect: () => void exportMessageAsEml(bodyHtml || bodyText ? { ...email, bodyHtml, bodyText } : email) },
    { id: 'print', label: 'Print', icon: Printer, onSelect: () => window.print() },
    {
      id: 'important',
      label: isImportant(email) ? 'Mark as not important' : 'Mark as important',
      icon: Bookmark,
      onSelect: () => dispatchMailAction({ action: 'toggle-important', targetEmailId: email.id, targetEmail: email }),
      hidden: readOnly,
    },
    { id: 'flag', label: email.isFlagged ? 'Clear flag' : 'Flag message', icon: Flag, onSelect: onToggleFlag, hidden: readOnly },
    { id: 'delete', label: 'Delete', icon: Trash2, onSelect: onDelete, tone: 'danger', divider: true, hidden: readOnly },
  ];

  return (
    <div data-ui="reading-pane-header" className="border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-surface text-neutral-800 dark:text-neutral-200 transition-colors p-3 md:p-4">
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <h1 className="min-w-0 text-base md:text-xl font-bold text-neutral-900 dark:text-white tracking-tight break-words line-clamp-2 md:line-clamp-none md:truncate">{email.subject || '(No subject)'}</h1>
        {((email.threadCount && email.threadCount > 1) || email.isThread) && (
          <span className="shrink-0 text-[0.6875rem] font-semibold px-2 py-0.5 rounded-full bg-accent/10 text-accent-fg border border-accent/30">
            {email.threadCount ? `${email.threadCount} messages` : 'Conversation'}
          </span>
        )}
      </div>

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <SenderAvatar name={senderName} address={email.fromAddress} folderId={email.folderId} explicitLogo={email.bimiLogoUrl} size="lg" className="w-10 h-10 shrink-0 font-bold" />
          <div className="min-w-0 flex flex-col">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button type="button" onClick={() => openProfile(senderName, email.fromAddress)} className="font-semibold text-sm text-neutral-900 dark:text-neutral-100 hover:text-accent-fg hover:underline transition-colors truncate text-left cursor-pointer">
                {senderName}
              </button>
              <VerifiedSenderTick message={email} />
              <span className="text-xs text-neutral-400 dark:text-neutral-500 truncate hidden sm:inline">&lt;{email.fromAddress}&gt;</span>
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1 mt-0.5">
              <span>To:</span>
              <span className="text-neutral-700 dark:text-neutral-300 font-medium truncate max-w-[200px] md:max-w-md">{formatRecipientsWithYou(email.to, myEmails)}</span>
              <button type="button" onClick={() => setIsHeaderExpanded((v) => !v)} className="ml-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 p-0.5 rounded transition-colors cursor-pointer" title="Toggle full message details">
                {isHeaderExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 shrink-0">
          <div className="flex items-center gap-0.5">
            <SnoozeMenu email={email} />
            <button onClick={onReply} className={ICON_BUTTON} title="Reply"><CornerUpLeft className="w-4 h-4" /></button>
            <button onClick={onReplyAll} className={`${ICON_BUTTON} hidden md:inline-flex`} title="Reply all"><ReplyAll className="w-4 h-4" /></button>
            <button onClick={onForward} className={ICON_BUTTON} title="Forward"><CornerUpRight className="w-4 h-4" /></button>
            <button onClick={() => onZoom(-0.1)} disabled={zoom <= 0.8} className={`${ICON_BUTTON} hidden md:inline-flex disabled:opacity-40`} title="Smaller text"><ZoomOut className="w-4 h-4" /></button>
            <button onClick={() => onZoom(0.1)} disabled={zoom >= 1.6} className={`${ICON_BUTTON} hidden md:inline-flex disabled:opacity-40`} title={`Larger text (${Math.round(zoom * 100)}%)`}><ZoomIn className="w-4 h-4" /></button>
            <button onClick={onToggleFocus} className={`${ICON_BUTTON} hidden md:inline-flex`} title={focusMode ? 'Exit focus mode (Esc)' : 'Focus mode'}>
              {focusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            {!focusMode && (
              <Link href={`/mail/view/${email.id}#${openInWindowSlug}`} prefetch={false} className={`${ICON_BUTTON} hidden md:inline-flex`} title="Open in new window"><LayoutGrid className="w-4 h-4" /></Link>
            )}
            {onToggleCanvas && (
              <button
                onClick={onToggleCanvas}
                className={`${ICON_BUTTON} hidden md:inline-flex`}
                title={isCanvasDark ? 'Switch email canvas to light' : 'Switch email canvas to dark'}
              >
                {isCanvasDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}
            <ReadingPaneMoreMenu items={menuItems} />
          </div>
          <span className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 font-medium whitespace-nowrap">{formattedDate}</span>
        </div>
      </div>

      {isHeaderExpanded && <ReadingPaneHeaderDetails email={email} formattedDate={formattedDate} myEmails={myEmails} />}
      <ProfileCardModal contact={profileContact} isOpen={Boolean(profileContact)} onClose={() => setProfileContact(null)} />
    </div>
  );
}
