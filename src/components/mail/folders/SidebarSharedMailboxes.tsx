'use client';

import React, { useState } from 'react';
import { ChevronRight } from '@/components/ui/icons';
import type { MailFolder } from '@/types';
import type { SharedFolderNode, SharedMailbox } from '@/lib/sharedFolders';
import { cn } from '@/lib/utils';
import { FolderItem } from './FolderItem';

interface SidebarSharedMailboxesProps {
  mailboxes: SharedMailbox[];
  currentFolder?: string;
  onSelect: (folderId: string) => void;
  onRefresh?: (folder: MailFolder) => Promise<void> | void;
  onContextMenu?: (e: React.MouseEvent, folder: MailFolder) => void;
  onDropEmail?: (emailId: string, folderId: string) => void;
}

function Collapse({ open, children }: { open: boolean; children: React.ReactNode }) {
  return (
    <div
      aria-hidden={!open}
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
      )}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

const Chevron = ({ open }: { open: boolean }) => (
  <ChevronRight className={cn('w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-out', open && 'rotate-90')} />
);

/**
 * "Shared": each mailbox shared with this account, collapsible like the
 * account's own folder tree, with its folders under it.
 */
export function SidebarSharedMailboxes({
  mailboxes,
  currentFolder,
  onSelect,
  onRefresh,
  onContextMenu,
  onDropEmail,
}: SidebarSharedMailboxesProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
  if (mailboxes.length === 0) return null;

  const toggle = (key: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const renderNodes = (nodes: SharedFolderNode[], depth: number): React.ReactNode =>
    nodes.map((node) => (
      <React.Fragment key={node.folder.id}>
        <FolderItem
          folder={node.folder}
          iconSpecial={node.role}
          sharedBadge
          depth={depth}
          isSelected={currentFolder === node.folder.id}
          onSelect={onSelect}
          onRefresh={onRefresh}
          onContextMenu={onContextMenu}
          onDropEmail={onDropEmail}
        />
        {node.children.length > 0 && renderNodes(node.children, depth + 1)}
      </React.Fragment>
    ));

  return (
    <div data-ui="shared-mailboxes">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
        className="w-full flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
      >
        <Chevron open={isOpen} />
        <span>Shared</span>
      </button>

      <Collapse open={isOpen}>
        <div className="mt-1 pl-2 space-y-1">
          {mailboxes.map((mailbox) => {
            const open = !collapsed.has(mailbox.key);
            return (
              <div key={mailbox.key}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => toggle(mailbox.key)}
                  title={mailbox.name}
                  className="w-full flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <Chevron open={open} />
                  <span className="truncate">{mailbox.name}</span>
                  {!open && mailbox.unreadCount > 0 && (
                    <span className="ml-auto shrink-0 text-xs font-semibold text-accent-fg">{mailbox.unreadCount}</span>
                  )}
                </button>
                <Collapse open={open}>
                  <div className="space-y-0.5 mt-1 pl-2">{renderNodes(mailbox.children, 0)}</div>
                </Collapse>
              </div>
            );
          })}
        </div>
      </Collapse>
    </div>
  );
}
