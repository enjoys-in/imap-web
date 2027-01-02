'use client';

import React from 'react';
import { ContextMenu } from '@/components/ui/ContextMenu';
import { dispatchMailAction } from '@/lib/events/mailActionEvents';
import { READ_ONLY_MESSAGE, isReadOnlyFolder } from '@/lib/sharedAccess';
import { buildDestinationItems, buildMailContextMenuItems, type MailContextTarget, type RunMailAction } from './mailContextMenuItems';

interface MailItemContextMenuProps {
  target: MailContextTarget;
  position: { x: number; y: number };
  variant?: 'full' | 'move';
  onClose: () => void;
}

export function MailItemContextMenu({ target, position, variant = 'full', onClose }: MailItemContextMenuProps) {
  const run: RunMailAction = (action, detail) =>
    dispatchMailAction({
      ...detail,
      action,
      targetEmailId: target.email.id,
      targetEmail: target.email,
      targetEmails: target.members,
    });

  const readOnly = target.members.some((member) => isReadOnlyFolder(member.folderId));
  const items =
    variant !== 'move'
      ? buildMailContextMenuItems(target, run)
      : readOnly
      ? [{ label: READ_ONLY_MESSAGE, disabled: true }]
      : buildDestinationItems(target, 'move-to', run);
  return <ContextMenu x={position.x} y={position.y} items={items} onClose={onClose} />;
}
