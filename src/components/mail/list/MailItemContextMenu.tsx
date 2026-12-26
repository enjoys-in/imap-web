'use client';

import React from 'react';
import { ContextMenu } from '@/components/ui/ContextMenu';
import { dispatchMailAction } from '@/lib/events/mailActionEvents';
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

  const items = variant === 'move' ? buildDestinationItems(target, 'move-to', run) : buildMailContextMenuItems(target, run);
  return <ContextMenu x={position.x} y={position.y} items={items} onClose={onClose} />;
}
