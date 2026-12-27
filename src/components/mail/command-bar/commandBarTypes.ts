import React from 'react';

export type CommandBarActionId =
  | 'delete'
  | 'archive'
  | 'move'
  | 'report-junk'
  | 'snooze'
  | 'report-phishing'
  | 'reply'
  | 'reply-all'
  | 'forward'
  | 'toggle-read'
  | 'toggle-flag'
  | 'toggle-important'
  | 'undo'
  | 'deselect';

export interface CommandBarActionItem {
  id: CommandBarActionId;
  label: string;
  icon: React.ElementType;
  iconColor?: string;
  enabled: boolean;
  title: string;
  isSpecial?: 'move' | 'snooze';
  dividerBefore?: boolean;
}

/** Button width (gap included) at the default text scale, in the widest of the app's fonts. */
export const ACTION_WIDTHS: Record<CommandBarActionId, number> = {
  delete: 77,
  archive: 83,
  move: 106,
  'report-junk': 108,
  snooze: 83,
  'report-phishing': 132,
  reply: 72,
  'reply-all': 89,
  forward: 87,
  'toggle-read': 125,
  'toggle-flag': 64,
  'toggle-important': 95,
  undo: 70,
  deselect: 91,
};

export const OVERFLOW_BUTTON_WIDTH = 40;

/** Icon and padding: the part of a button the text scale leaves alone. */
const FIXED_WIDTH = 36;
const TEXT_SCALE = { small: 0.9, medium: 1, large: 1.1 } as const;

export function actionWidth(action: CommandBarActionItem, fontSize: keyof typeof TEXT_SCALE): number {
  const label = (ACTION_WIDTHS[action.id] || 80) - FIXED_WIDTH;
  return FIXED_WIDTH + label * TEXT_SCALE[fontSize] + (action.dividerBefore ? 11 : 0);
}
