/**
 * Keyboard shortcut types.
 *
 * A binding is one or two strokes separated by a space. A stroke is optional
 * modifiers then a key, joined by "+": `e`, `#`, `Shift+r`, `Ctrl+z`, `g i`.
 * Letters are lower-case; Shift is written only for letters and named keys,
 * since it is already part of symbols such as `#` and `?`.
 */
export type ShortcutBinding = string;

export type ShortcutPresetId = 'airsend' | 'gmail' | 'outlook';

export type ShortcutGroup = 'navigation' | 'triage' | 'compose' | 'app';

export type ShortcutActionId =
  | 'next-message'
  | 'previous-message'
  | 'search'
  | 'show-help'
  | 'go-inbox'
  | 'go-calendar'
  | 'go-settings'
  | 'archive'
  | 'delete'
  | 'delete-permanent'
  | 'toggle-flag'
  | 'toggle-read'
  | 'mark-read'
  | 'mark-unread'
  | 'snooze'
  | 'undo'
  | 'compose'
  | 'reply'
  | 'reply-all'
  | 'forward';

export interface ShortcutActionDef {
  id: ShortcutActionId;
  label: string;
  group: ShortcutGroup;
  /** Needs an open or selected message to do anything. */
  needsMessage?: boolean;
}

export type ShortcutBindingMap = Record<ShortcutActionId, ShortcutBinding[]>;

/** User changes on top of a preset; only actions that differ are stored. */
export type ShortcutOverrides = Partial<Record<ShortcutActionId, ShortcutBinding[]>>;

export interface ShortcutConflict {
  actionId: ShortcutActionId;
  binding: ShortcutBinding;
  /** `same`: identical keys. `prefix`: one binding is the first stroke of the other's sequence. */
  kind: 'same' | 'prefix';
}
