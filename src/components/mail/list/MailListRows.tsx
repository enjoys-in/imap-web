'use client';

import React from 'react';
import { ChevronDown } from '@/components/ui/icons';
import { MailMessage, MailMessageMetadata } from '@/types';
import { dispatchMailAction } from '@/lib/events/mailActionEvents';
import { MailListItem } from './MailListItem';
import { MailThreadSubItems } from './MailThreadSubItems';
import type { ConversationRow } from './useConversationView';
import { useConversationActions } from './useConversationActions';

type ListEmail = MailMessageMetadata | MailMessage;

interface MailListRowsProps {
  pinned: ListEmail[];
  rows: ConversationRow[];
  activeId: string | null | undefined;
  selectedIds: string[];
  isWideLayout: boolean;
  cardsRows: 2 | 3;
  onSelect: (id: string, folderId?: string) => void;
  onOpen: (email: ListEmail) => void;
  onToggleCheck: (id: string) => void;
  onContextMenu: (event: React.MouseEvent, email: ListEmail, members?: ListEmail[]) => void;
  onMoveMenu: (event: React.MouseEvent, email: ListEmail, members?: ListEmail[]) => void;
}

const act = (action: 'toggle-flag' | 'toggle-pin' | 'toggle-read' | 'delete', email: ListEmail) => () =>
  dispatchMailAction({ action, targetEmailId: email.id, targetEmail: email });

/** Pinned messages, then one row per conversation with its expandable older messages. */
export function MailListRows({
  pinned,
  rows,
  activeId,
  selectedIds,
  isWideLayout,
  cardsRows,
  onSelect,
  onOpen,
  onToggleCheck,
  onContextMenu,
  onMoveMenu,
}: MailListRowsProps) {
  const conversation = useConversationActions();
  const selectedSet = new Set(selectedIds);
  const hasAnySelection = selectedIds.length > 0;
  const common = { isWideLayout, cardsRows, hasAnySelection, onSelect, onOpen };

  return (
    <>
      {pinned.length > 0 && (
        <div>
          {pinned.map((email) => (
            <MailListItem
              key={`pin-${email.id}`}
              {...common}
              email={email}
              onContextMenu={(event) => onContextMenu(event, email)}
              onMoveMenu={(event) => onMoveMenu(event, email)}
              isSelected={email.id === activeId}
              isChecked={selectedSet.has(email.id)}
              onToggleCheck={onToggleCheck}
              onToggleFlag={act('toggle-flag', email)}
              onTogglePin={act('toggle-pin', email)}
              onToggleRead={act('toggle-read', email)}
              onDelete={act('delete', email)}
            />
          ))}
        </div>
      )}

      {rows.length > 0 && (
        <div>
          <div data-ui="mail-section-header" className="px-3 py-1.5 flex items-center gap-1.5 text-xs font-bold text-neutral-800 dark:text-white bg-neutral-100 dark:bg-elevated border-y border-neutral-200 dark:border-neutral-800">
            <ChevronDown className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-300" />
            <span>Messages</span>
          </div>

          {rows.map(({ conversation: thread, row, senderLabel, others, memberIds }) => {
            const isExpanded = conversation.expandedKeys.has(thread.key);
            const hasThread = others.length > 0;
            const containsActive = Boolean(activeId && memberIds.includes(activeId));
            const allChecked = memberIds.every((id) => selectedSet.has(id));

            return (
              <React.Fragment key={thread.key}>
                <MailListItem
                  {...common}
                  email={row}
                  onContextMenu={(event) => onContextMenu(event, thread.latest, thread.members)}
                  onMoveMenu={(event) => onMoveMenu(event, thread.latest, thread.members)}
                  senderLabel={senderLabel}
                  isSelected={activeId === thread.latest.id || (containsActive && !isExpanded)}
                  isChecked={allChecked}
                  isThread={hasThread}
                  isThreadExpanded={isExpanded}
                  onToggleThreadExpand={() => conversation.toggleExpanded(thread.key)}
                  onToggleCheck={hasThread ? () => conversation.toggleChecked(memberIds, allChecked) : onToggleCheck}
                  onToggleFlag={act('toggle-flag', thread.latest)}
                  onTogglePin={act('toggle-pin', thread.latest)}
                  onToggleRead={hasThread ? () => conversation.markRead(thread.members, thread.unreadCount > 0) : act('toggle-read', thread.latest)}
                  onDelete={hasThread ? () => conversation.remove(thread.members) : act('delete', thread.latest)}
                />
                {hasThread && (
                  <MailThreadSubItems
                    subEmails={others}
                    activeId={activeId}
                    selectedIds={selectedIds}
                    isExpanded={isExpanded}
                    onSelect={onSelect}
                    onContextMenu={onContextMenu}
                    onToggleCheck={onToggleCheck}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}
    </>
  );
}
