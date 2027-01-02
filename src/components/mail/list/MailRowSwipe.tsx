'use client';

import React from 'react';
import { useGeneralSettingsStore, type SwipeActionType } from '@/stores/useGeneralSettingsStore';
import { dispatchMailAction } from '@/lib/events/mailActionEvents';
import { useSwipeAction } from '@/hooks/useSwipeAction';
import { getSwipeActionMeta } from '../actions/mailActionCatalog';
import { cn } from '@/lib/utils';
import { isReadOnlyFolder } from '@/lib/sharedAccess';

export interface RowActionHandlers {
  onToggleRead: (id: string) => void;
  onToggleFlag: (id: string) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
}

function runSwipeAction(action: SwipeActionType, id: string, folderId: string, handlers: RowActionHandlers) {
  if (action === 'delete') handlers.onDelete(id);
  else if (action === 'read') handlers.onToggleRead(id);
  else if (action === 'flag') handlers.onToggleFlag(id);
  else if (action === 'pin') handlers.onTogglePin(id);
  else if (action === 'archive') dispatchMailAction({ action: 'archive', targetEmailId: id, targetFolderId: folderId });
}

interface MailRowSwipeProps extends RowActionHandlers {
  emailId: string;
  folderId: string;
  children: React.ReactNode;
}

/**
 * Wraps a message row with the touch swipe gestures chosen in
 * Settings → Customize actions, revealing the action underneath.
 */
export function MailRowSwipe({ emailId, folderId, children, ...handlers }: MailRowSwipeProps) {
  const chosenRight = useGeneralSettingsStore((s) => s.swipeRightAction || 'read');
  const chosenLeft = useGeneralSettingsStore((s) => s.swipeLeftAction || 'delete');
  // In a read-only shared mailbox a swipe can only mark read or unread.
  const readOnly = isReadOnlyFolder(folderId);
  const allowed = (action: SwipeActionType): SwipeActionType => (readOnly && action !== 'read' ? 'none' : action);
  const rightAction = allowed(chosenRight);
  const leftAction = allowed(chosenLeft);

  const swipe = useSwipeAction({
    enabled: rightAction !== 'none' || leftAction !== 'none',
    onSwipeRight: rightAction !== 'none' ? () => runSwipeAction(rightAction, emailId, folderId, handlers) : undefined,
    onSwipeLeft: leftAction !== 'none' ? () => runSwipeAction(leftAction, emailId, folderId, handlers) : undefined,
  });

  const meta = swipe.direction ? getSwipeActionMeta(swipe.direction === 'right' ? rightAction : leftAction) : null;
  const Icon = meta?.icon;

  return (
    <div className="relative overflow-hidden touch-pan-y" {...swipe.handlers}>
      {meta && Icon && (
        <div
          aria-hidden
          className={cn(
            'absolute inset-0 flex items-center px-5 text-white text-xs font-semibold gap-2 transition-opacity',
            swipe.direction === 'right' ? 'justify-start' : 'justify-end',
            swipe.armed ? 'opacity-100' : 'opacity-70'
          )}
          style={{ backgroundColor: meta.color }}
        >
          <Icon className={cn('w-4 h-4 transition-transform', swipe.armed && 'scale-125')} />
          <span>{meta.label}</span>
        </div>
      )}
      <div
        className={cn('relative', swipe.offset === 0 && 'transition-transform duration-200 ease-out')}
        style={swipe.offset ? { transform: `translateX(${swipe.offset}px)` } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
