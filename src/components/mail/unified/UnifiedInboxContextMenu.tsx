'use client';

import React from 'react';
import { Archive, Copy, ExternalLink, Flag, Mail, MailOpen, Trash2 } from '@/components/ui/icons';
import { ContextMenu, type ContextMenuItem } from '@/components/ui/ContextMenu';
import { getAccountMailPath } from '@/lib/accountRouter';
import { archiveUnified, deleteUnified, setUnifiedFlag, setUnifiedRead } from '@/lib/accounts/unifiedActions';
import type { UnifiedMessage } from '@/lib/accounts/unifiedInbox';
import { useToastStore } from '@/stores/useToastStore';

interface UnifiedInboxContextMenuProps {
  message: UnifiedMessage;
  position: { x: number; y: number };
  onOpen: (message: UnifiedMessage) => void;
  onClose: () => void;
}

async function copyAddress(address: string): Promise<void> {
  const copied = await navigator.clipboard.writeText(address).then(() => true, () => false);
  useToastStore.getState().addToast(
    copied
      ? { title: 'Address copied', description: address, type: 'success' }
      : { title: 'Could not copy', description: 'The browser blocked access to the clipboard.', type: 'error' }
  );
}

export function UnifiedInboxContextMenu({ message, position, onOpen, onClose }: UnifiedInboxContextMenuProps) {
  const items: ContextMenuItem[] = [
    { label: 'Open', icon: MailOpen, onClick: () => onOpen(message) },
    {
      label: 'Open in new window',
      icon: ExternalLink,
      onClick: () => window.open(getAccountMailPath(message.accountIndex, 'inbox', message.id), '_blank'),
    },
    { divider: true, label: '' },
    { label: 'Delete', icon: Trash2, destructive: true, onClick: () => void deleteUnified(message) },
    { label: 'Archive', icon: Archive, iconColor: 'text-emerald-500', onClick: () => void archiveUnified(message) },
    { divider: true, label: '' },
    {
      label: message.isRead ? 'Mark as unread' : 'Mark as read',
      icon: message.isRead ? Mail : MailOpen,
      onClick: () => void setUnifiedRead(message, !message.isRead),
    },
    {
      label: message.isFlagged ? 'Clear flag' : 'Flag',
      icon: Flag,
      iconColor: 'text-rose-500',
      onClick: () => void setUnifiedFlag(message, !message.isFlagged),
    },
    { divider: true, label: '' },
    { label: 'Copy sender address', icon: Copy, disabled: !message.fromAddress, onClick: () => void copyAddress(message.fromAddress) },
  ];
  return <ContextMenu x={position.x} y={position.y} items={items} onClose={onClose} />;
}
