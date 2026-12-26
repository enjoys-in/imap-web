import type { ShortcutActionDef, ShortcutActionId, ShortcutBindingMap, ShortcutGroup, ShortcutPresetId } from './types';

/** Every rebindable action, in display order. */
export const SHORTCUT_ACTIONS: readonly ShortcutActionDef[] = [
  { id: 'next-message', label: 'Next message', group: 'navigation' },
  { id: 'previous-message', label: 'Previous message', group: 'navigation' },
  { id: 'search', label: 'Search mail', group: 'navigation' },
  { id: 'go-inbox', label: 'Go to Inbox', group: 'navigation' },
  { id: 'go-calendar', label: 'Go to Calendar', group: 'navigation' },
  { id: 'go-settings', label: 'Go to Settings', group: 'navigation' },
  { id: 'archive', label: 'Archive', group: 'triage', needsMessage: true },
  { id: 'delete', label: 'Delete', group: 'triage', needsMessage: true },
  { id: 'delete-permanent', label: 'Delete permanently', group: 'triage', needsMessage: true },
  { id: 'toggle-flag', label: 'Flag / unflag', group: 'triage', needsMessage: true },
  { id: 'toggle-read', label: 'Toggle read / unread', group: 'triage', needsMessage: true },
  { id: 'mark-read', label: 'Mark as read', group: 'triage', needsMessage: true },
  { id: 'mark-unread', label: 'Mark as unread', group: 'triage', needsMessage: true },
  { id: 'snooze', label: 'Snooze until tomorrow', group: 'triage', needsMessage: true },
  { id: 'undo', label: 'Undo last action', group: 'triage' },
  { id: 'compose', label: 'New message', group: 'compose' },
  { id: 'reply', label: 'Reply', group: 'compose', needsMessage: true },
  { id: 'reply-all', label: 'Reply all', group: 'compose', needsMessage: true },
  { id: 'forward', label: 'Forward', group: 'compose', needsMessage: true },
  { id: 'show-help', label: 'Show keyboard shortcuts', group: 'app' },
];

export const SHORTCUT_GROUPS: readonly { id: ShortcutGroup; label: string }[] = [
  { id: 'navigation', label: 'Navigation' },
  { id: 'triage', label: 'Triage' },
  { id: 'compose', label: 'Compose & reply' },
  { id: 'app', label: 'App' },
];

const ACTION_BY_ID = new Map(SHORTCUT_ACTIONS.map((a) => [a.id, a]));

export function getShortcutAction(id: ShortcutActionId): ShortcutActionDef {
  return ACTION_BY_ID.get(id) ?? { id, label: id, group: 'app' };
}

export function isShortcutActionId(value: string): value is ShortcutActionId {
  return ACTION_BY_ID.has(value as ShortcutActionId);
}

export interface ShortcutPreset {
  id: ShortcutPresetId;
  label: string;
  description: string;
  bindings: ShortcutBindingMap;
}

const GO_TO = { 'go-inbox': ['g i'], 'go-calendar': ['g c'], 'go-settings': ['g s'] };

const AIRSEND: ShortcutBindingMap = {
  'next-message': ['j', 'ArrowDown'],
  'previous-message': ['k', 'ArrowUp'],
  search: ['/'],
  ...GO_TO,
  archive: ['e', 'y'],
  delete: ['#', 'Delete'],
  'delete-permanent': ['Shift+Delete'],
  'toggle-flag': ['s'],
  'toggle-read': ['u'],
  'mark-read': [],
  'mark-unread': [],
  snooze: ['h'],
  undo: ['z'],
  compose: ['c'],
  reply: ['r'],
  'reply-all': ['a'],
  forward: ['f'],
  'show-help': ['?'],
};

const GMAIL: ShortcutBindingMap = {
  'next-message': ['j'],
  'previous-message': ['k'],
  search: ['/'],
  ...GO_TO,
  archive: ['e'],
  delete: ['#'],
  'delete-permanent': [],
  'toggle-flag': ['s'],
  'toggle-read': [],
  'mark-read': ['Shift+i'],
  'mark-unread': ['Shift+u'],
  snooze: ['b'],
  undo: ['z'],
  compose: ['c'],
  reply: ['r'],
  'reply-all': ['a'],
  forward: ['f'],
  'show-help': ['?'],
};

const OUTLOOK: ShortcutBindingMap = {
  'next-message': ['ArrowDown', 'Ctrl+.'],
  'previous-message': ['ArrowUp', 'Ctrl+,'],
  search: ['Alt+q', '/'],
  ...GO_TO,
  archive: ['e', 'Backspace'],
  delete: ['Delete'],
  'delete-permanent': ['Shift+Delete'],
  'toggle-flag': ['Insert'],
  'toggle-read': [],
  'mark-read': ['q'],
  'mark-unread': ['u'],
  snooze: ['b'],
  undo: ['Ctrl+z'],
  compose: ['n'],
  reply: ['r'],
  'reply-all': ['Shift+r'],
  forward: ['Shift+f'],
  'show-help': ['?'],
};

export const SHORTCUT_PRESETS: readonly ShortcutPreset[] = [
  { id: 'airsend', label: 'AirSend default', description: 'J/K to move, E archive, # delete, R reply.', bindings: AIRSEND },
  { id: 'gmail', label: 'Gmail', description: 'Gmail keys: Shift+I / Shift+U read state, B snooze, G then I.', bindings: GMAIL },
  { id: 'outlook', label: 'Outlook', description: 'Outlook keys: N new, Q / U read state, Shift+R reply all.', bindings: OUTLOOK },
];

export const DEFAULT_SHORTCUT_PRESET: ShortcutPresetId = 'airsend';

export function getShortcutPreset(id: ShortcutPresetId): ShortcutPreset {
  return SHORTCUT_PRESETS.find((p) => p.id === id) ?? SHORTCUT_PRESETS[0];
}

export function isShortcutPresetId(value: unknown): value is ShortcutPresetId {
  return SHORTCUT_PRESETS.some((p) => p.id === value);
}

/** Shortcuts that work everywhere and cannot be changed, shown for reference. */
export const FIXED_SHORTCUTS: readonly { label: string; binding: string }[] = [
  { label: 'Close dialogs / cancel', binding: 'Escape' },
  { label: 'Send message (in compose)', binding: 'Ctrl+Enter' },
  { label: 'Send and archive (reply / forward)', binding: 'Ctrl+Shift+Enter' },
];
