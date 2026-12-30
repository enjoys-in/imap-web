'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { formatFullDateTime } from '@/lib/dateUtils';
import { ChevronDown, ChevronsDownUp, ChevronsUpDown, CornerUpLeft, CornerUpRight, MessageSquare, Reply } from '@/components/ui/icons';
import { useComposeStore, useMailStore } from '@/stores';
import { emailsApi } from '@/lib/api';
import { SenderAvatar } from '@/components/mail/SenderAvatar';
import { VerifiedSenderTick } from '@/components/mail/VerifiedSenderTick';
import { formatRecipientsWithYou } from '@/lib/recipientUtils';
import { findRow } from '@/lib/mailRows';
import { cn } from '@/lib/utils';
import { MailMessage, MailMessageMetadata } from '@/types';
import { ReadingPaneAttachments } from './ReadingPaneAttachments';
import { SandboxedEmailBody } from './SandboxedEmailBody';
import { conversationMessageKey } from './useConversationThread';

type AnyMessage = MailMessage | MailMessageMetadata;
type Body = { bodyHtml?: string; bodyText?: string };

/** Above this many messages the middle of the stack folds into an "N older messages" pill. */
const FOLD_THRESHOLD = 4;

/** Conversations fill in while loading; wait until what is shown has settled. */
const READ_AFTER_MS = 300;

interface ConversationMessageStackProps {
  /** In display order. */
  messages: AnyMessage[];
  myEmails: string[];
  allowExternalImages?: boolean;
  /** Messages expanded initially besides the unread ones (e.g. the newest). */
  defaultExpandedKeys?: string[];
  title?: string;
}

function snippet(message: AnyMessage, body?: Body): string {
  const text = message.preview || body?.bodyText || ('bodyText' in message ? message.bodyText : '') || '';
  return text.replace(/\s+/g, ' ').trim();
}

export function ConversationMessageStack({
  messages,
  myEmails,
  allowExternalImages = false,
  defaultExpandedKeys = [],
  title = 'Earlier messages in conversation',
}: ConversationMessageStackProps) {
  const openReply = useComposeStore((s) => s.openReply);
  const openForward = useComposeStore((s) => s.openForward);

  const keys = useMemo(() => messages.map(conversationMessageKey), [messages]);
  const initialExpanded = useMemo(
    () => new Set([...defaultExpandedKeys, ...messages.filter((m) => !m.isRead).map(conversationMessageKey)]),
    [messages, defaultExpandedKeys]
  );
  // Per-message overrides on top of the default (unread + requested) expansion.
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [unfolded, setUnfolded] = useState(false);
  const [bodies, setBodies] = useState<Record<string, Body>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  const isExpanded = useCallback(
    (key: string) => overrides[key] ?? initialExpanded.has(key),
    [overrides, initialExpanded]
  );

  // Lazy-load bodies of expanded messages that arrived without one.
  useEffect(() => {
    messages.forEach((message, i) => {
      const key = keys[i];
      const hasInline = 'bodyHtml' in message && Boolean(message.bodyHtml || message.bodyText);
      if (!isExpanded(key) || hasInline || bodies[key] || loading[key]) return;
      setLoading((prev) => ({ ...prev, [key]: true }));
      emailsApi
        .getEmailBody(message.id, message.folderId)
        .then((body) => setBodies((prev) => ({ ...prev, [key]: body })))
        .catch(() => setBodies((prev) => ({ ...prev, [key]: { bodyText: message.preview } })))
        .finally(() => setLoading((prev) => ({ ...prev, [key]: false })));
    });
  }, [messages, keys, isExpanded, bodies, loading]);

  // Unread messages shown open here have been opened: mark each read once, so
  // marking one unread again sticks. They stay open and unfolded.
  const handled = useRef<Set<string>>(new Set());
  const [readHere, setReadHere] = useState<ReadonlySet<string>>(() => new Set());
  useEffect(() => {
    const opened = messages.flatMap((message, i) =>
      !message.isRead && isExpanded(keys[i]) && !handled.current.has(keys[i]) ? [{ message, key: keys[i] }] : []
    );
    if (opened.length === 0) return;
    const timer = setTimeout(() => {
      const store = useMailStore.getState();
      // Messages of other folders are not in the list, so nothing else would show them as read.
      const unlisted = opened.filter(({ message }) => !findRow(store, message.id, message.folderId));
      opened.forEach(({ key }) => handled.current.add(key));
      setOverrides((prev) => ({ ...Object.fromEntries(opened.map(({ key }) => [key, true])), ...prev }));
      setUnfolded(true);
      if (unlisted.length > 0) setReadHere((prev) => new Set([...prev, ...unlisted.map(({ key }) => key)]));
      store.markOpened(opened.map(({ message }) => ({ id: message.id, folderId: message.folderId })));
    }, READ_AFTER_MS);
    return () => clearTimeout(timer);
  }, [messages, keys, isExpanded]);

  if (messages.length === 0) return null;

  // Never fold away an unread message.
  const middleUnread = messages.slice(1, -2).some((m) => !m.isRead);
  const folded = !unfolded && !middleUnread && messages.length > FOLD_THRESHOLD;
  const hiddenCount = folded ? messages.length - 3 : 0;
  const anyExpanded = keys.some(isExpanded);

  const setAll = (expanded: boolean) => {
    setUnfolded(expanded || unfolded);
    setOverrides(Object.fromEntries(keys.map((key) => [key, expanded])));
  };

  const withBody = (message: AnyMessage, key: string): AnyMessage =>
    bodies[key] ? { ...message, ...bodies[key] } as MailMessage : message;

  const renderCard = (message: AnyMessage, index: number) => {
    const key = keys[index];
    const expanded = isExpanded(key);
    const isRead = message.isRead || readHere.has(key);
    const body = bodies[key] ?? ('bodyHtml' in message ? { bodyHtml: message.bodyHtml, bodyText: message.bodyText } : undefined);
    const sender = message.fromName || message.fromAddress;
    const date = new Date(message.date);
    const dateLabel = Number.isNaN(date.getTime()) ? '' : formatFullDateTime(date);

    return (
      <div
        key={key}
        className={cn(
          'border rounded-lg overflow-hidden shadow-2xs transition-colors',
          expanded
            ? 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-canvas'
            : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-elevated'
        )}
      >
        <div
          onClick={() => setOverrides((prev) => ({ ...prev, [key]: !expanded }))}
          className="px-3 py-2 flex items-center gap-2.5 cursor-pointer hover:bg-neutral-100/70 dark:hover:bg-hover transition-colors"
        >
          <SenderAvatar name={sender} address={message.fromAddress} folderId={message.folderId} explicitLogo={message.bimiLogoUrl} size="sm" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className={cn('text-xs truncate', isRead ? 'font-semibold text-neutral-800 dark:text-neutral-200' : 'font-bold text-neutral-900 dark:text-white')}>
                {sender}
              </span>
              <VerifiedSenderTick message={message} />
              {!isRead && <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />}
            </div>
            {expanded ? (
              <span className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 truncate block">
                to {formatRecipientsWithYou(message.to, myEmails) || 'undisclosed recipients'}
              </span>
            ) : (
              <span className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 truncate block">{snippet(message, body)}</span>
            )}
          </div>
          <span className="text-[0.6875rem] text-neutral-400 font-medium shrink-0 hidden sm:inline">{dateLabel}</span>
          <ChevronDown className={cn('w-3.5 h-3.5 text-neutral-400 shrink-0 transition-transform duration-200', !expanded && '-rotate-90')} />
        </div>

        {expanded && (
          <div className="border-t border-neutral-200 dark:border-neutral-800">
            <ReadingPaneAttachments attachments={message.attachments} folder={message.folderId} uid={message.uid || message.id} />
            {loading[key] && !body ? (
              <div className="p-4 space-y-2 animate-pulse">
                <div className="h-3 bg-neutral-200 dark:bg-neutral-800 rounded w-3/4" />
                <div className="h-3 bg-neutral-200 dark:bg-neutral-800 rounded w-1/2" />
              </div>
            ) : (
              <SandboxedEmailBody
                bodyHtml={body?.bodyHtml || ''}
                bodyText={body?.bodyText || message.preview || ''}
                allowExternalImages={allowExternalImages}
              />
            )}
            <div className="px-3 py-2 flex items-center gap-1.5 border-t border-neutral-100 dark:border-neutral-800/80">
              <button type="button" onClick={() => openReply(withBody(message, key), false)} className="h-7 px-2.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-[0.6875rem] font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-hover flex items-center gap-1 cursor-pointer">
                <CornerUpLeft className="w-3.5 h-3.5" /> Reply
              </button>
              <button type="button" onClick={() => openReply(withBody(message, key), true)} className="h-7 px-2.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-[0.6875rem] font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-hover flex items-center gap-1 cursor-pointer">
                <Reply className="w-3.5 h-3.5" /> Reply all
              </button>
              <button type="button" onClick={() => openForward(withBody(message, key))} className="h-7 px-2.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-[0.6875rem] font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-hover flex items-center gap-1 cursor-pointer">
                <CornerUpRight className="w-3.5 h-3.5" /> Forward
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5 text-[0.6875rem] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
          <MessageSquare className="w-3 h-3 text-accent-fg" />
          <span>{title} ({messages.length})</span>
        </div>
        <button
          type="button"
          onClick={() => setAll(!anyExpanded)}
          className="flex items-center gap-1 text-[0.6875rem] font-semibold text-accent-fg hover:underline cursor-pointer"
        >
          {anyExpanded ? <ChevronsDownUp className="w-3.5 h-3.5" /> : <ChevronsUpDown className="w-3.5 h-3.5" />}
          {anyExpanded ? 'Collapse all' : 'Expand all'}
        </button>
      </div>

      {folded ? (
        <>
          {renderCard(messages[0], 0)}
          <button
            type="button"
            onClick={() => setUnfolded(true)}
            className="w-full flex items-center gap-2 py-1 cursor-pointer group"
          >
            <span className="flex-1 border-t border-dashed border-neutral-300 dark:border-neutral-700" />
            <span className="px-3 py-1 rounded-full border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-canvas text-[0.6875rem] font-semibold text-neutral-600 dark:text-neutral-300 group-hover:border-accent group-hover:text-accent-fg">
              {hiddenCount} older {hiddenCount === 1 ? 'message' : 'messages'}
            </span>
            <span className="flex-1 border-t border-dashed border-neutral-300 dark:border-neutral-700" />
          </button>
          {messages.slice(-2).map((message, i) => renderCard(message, messages.length - 2 + i))}
        </>
      ) : (
        messages.map(renderCard)
      )}
    </div>
  );
}
