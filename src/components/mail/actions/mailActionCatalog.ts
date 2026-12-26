import { Archive, Ban, ExternalLink, Flag, FolderInput, Mail, Pin, Trash2 } from '@/components/ui/icons';
import type React from 'react';
import { NOTIFICATION_ACTIONS, type NotificationActionType } from '@/constants';
import type { QuickActionType, SwipeActionType } from '@/stores/useGeneralSettingsStore';

type Icon = React.ComponentType<{ className?: string }>;

export interface ActionMeta<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon: Icon;
}

/** Hover buttons on message rows (Settings → Customize actions). */
export const QUICK_ACTION_OPTIONS: readonly ActionMeta<QuickActionType>[] = [
  { value: 'move', label: 'Move to a folder', icon: FolderInput },
  { value: 'read', label: 'Mark as read or unread', icon: Mail },
  { value: 'flag', label: 'Flag', icon: Flag },
  { value: 'pin', label: 'Pin', icon: Pin },
  { value: 'archive', label: 'Archive', icon: Archive },
  { value: 'delete', label: 'Delete', icon: Trash2 },
];

export interface SwipeActionMeta extends ActionMeta<SwipeActionType> {
  /** Background revealed behind the row while swiping. */
  color: string;
}

export const SWIPE_ACTION_OPTIONS: readonly SwipeActionMeta[] = [
  { value: 'delete', label: 'Delete', icon: Trash2, color: '#d13438' },
  { value: 'archive', label: 'Archive', icon: Archive, color: '#107c10' },
  { value: 'read', label: 'Mark as read or unread', icon: Mail, color: '#0078d4' },
  { value: 'flag', label: 'Flag', icon: Flag, color: '#ca5010' },
  { value: 'pin', label: 'Pin', icon: Pin, color: '#8764b8' },
  { value: 'none', label: 'None', icon: Ban, color: '#8a8886' },
];

export function getSwipeActionMeta(value: SwipeActionType): SwipeActionMeta {
  return SWIPE_ACTION_OPTIONS.find((o) => o.value === value) ?? SWIPE_ACTION_OPTIONS[SWIPE_ACTION_OPTIONS.length - 1];
}

/** Buttons on new-mail notifications (in-app toasts and web push). */
export const NOTIFICATION_ACTION_OPTIONS: readonly ActionMeta<NotificationActionType>[] = [
  { value: NOTIFICATION_ACTIONS.OPEN, label: 'Open mail', description: 'Open the conversation in the reading pane', icon: ExternalLink },
  { value: NOTIFICATION_ACTIONS.READ, label: 'Mark as read', description: 'Mark the message as read', icon: Mail },
  { value: NOTIFICATION_ACTIONS.DELETE, label: 'Delete', description: 'Move the message to Deleted items', icon: Trash2 },
  { value: NOTIFICATION_ACTIONS.ARCHIVE, label: 'Archive', description: 'Move the message to Archive', icon: Archive },
  { value: NOTIFICATION_ACTIONS.FLAG, label: 'Flag', description: 'Flag the message for follow-up', icon: Flag },
];

export const MAX_NOTIFICATION_BUTTONS = 2;

/**
 * Toggle `value` in a list that must keep between 1 and `max` entries; adding
 * past the limit drops the oldest. Returns null when removing would empty it.
 */
export function toggleLimited<T>(list: readonly T[], value: T, max: number): T[] | null {
  if (list.includes(value)) {
    return list.length <= 1 ? null : list.filter((v) => v !== value);
  }
  const next = [...list, value];
  return next.length > max ? next.slice(next.length - max) : next;
}
