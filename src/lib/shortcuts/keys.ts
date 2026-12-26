import type { ShortcutBinding } from './types';

/** The parts of a KeyboardEvent the matcher needs (keeps it testable without the DOM). */
export interface KeyStrokeInput {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
}

const MODIFIER_KEYS = new Set(['Control', 'Alt', 'Shift', 'Meta', 'AltGraph', 'CapsLock', 'OS', 'Fn']);
const MODIFIER_ORDER = ['Ctrl', 'Alt', 'Shift', 'Meta'] as const;
const KEY_ALIASES: Record<string, string> = { ' ': 'Space', Spacebar: 'Space', Esc: 'Escape', Del: 'Delete' };

function normalizeKey(key: string): string {
  const aliased = KEY_ALIASES[key] ?? key;
  return aliased.length === 1 ? aliased.toLowerCase() : aliased;
}

function isLetter(key: string): boolean {
  return /^[a-z]$/.test(key);
}

/** Shift is meaningful for letters and named keys; for symbols it is already in the character. */
function keepsShift(key: string): boolean {
  return key.length > 1 || isLetter(key);
}

/**
 * The canonical stroke for a key press, e.g. `e`, `Shift+r`, `Ctrl+z`, `#`.
 * Returns null for a lone modifier press.
 */
export function strokeFromEvent(e: KeyStrokeInput): string | null {
  if (!e.key || MODIFIER_KEYS.has(e.key) || e.key === 'Unidentified' || e.key === 'Dead') return null;
  const key = normalizeKey(e.key);
  const mods: string[] = [];
  if (e.ctrlKey) mods.push('Ctrl');
  if (e.altKey) mods.push('Alt');
  if (e.shiftKey && keepsShift(key)) mods.push('Shift');
  if (e.metaKey) mods.push('Meta');
  return [...mods, key].join('+');
}

/** Puts a hand-written stroke into canonical form (modifier order, case, aliases). */
export function normalizeStroke(stroke: string): string {
  const parts = stroke.split('+');
  // A trailing "+" means the key itself is "+", e.g. "Ctrl++".
  const rawKey = stroke.endsWith('++') || stroke === '+' ? '+' : parts.pop() ?? '';
  const mods = new Set(parts.filter(Boolean).map((m) => (m.toLowerCase() === 'control' ? 'ctrl' : m.toLowerCase())));
  const key = normalizeKey(rawKey);
  const ordered = MODIFIER_ORDER.filter((m) => mods.has(m.toLowerCase()) && (m !== 'Shift' || keepsShift(key)));
  return [...ordered, key].join('+');
}

export function splitBinding(binding: ShortcutBinding): string[] {
  return binding.trim().split(/\s+/).filter(Boolean);
}

export function normalizeBinding(binding: ShortcutBinding): ShortcutBinding {
  return splitBinding(binding).map(normalizeStroke).join(' ');
}

/** True when keys typed here are text, so single-key shortcuts must not fire. */
export function isTypingTarget(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (el as HTMLInputElement).type;
    return !['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file'].includes(type);
  }
  return (el as HTMLElement).isContentEditable === true;
}

const KEY_LABELS: Record<string, string> = {
  ArrowDown: '↓',
  ArrowUp: '↑',
  ArrowLeft: '←',
  ArrowRight: '→',
  Delete: 'Del',
  Escape: 'Esc',
  Backspace: 'Backspace',
  Insert: 'Ins',
  Meta: 'Win/⌘',
};

function labelKey(part: string): string {
  if (KEY_LABELS[part]) return KEY_LABELS[part];
  return part.length === 1 ? part.toUpperCase() : part;
}

/** Display form: one array of key caps per stroke, e.g. `g i` → [["G"], ["I"]]. */
export function formatBinding(binding: ShortcutBinding): string[][] {
  return splitBinding(binding).map((stroke) => {
    const parts = stroke === '+' ? ['+'] : stroke.endsWith('++') ? [...stroke.slice(0, -2).split('+'), '+'] : stroke.split('+');
    return parts.map(labelKey);
  });
}

/** A readable one-line label, e.g. "Shift+R" or "G then I". */
export function bindingLabel(binding: ShortcutBinding): string {
  return formatBinding(binding)
    .map((caps) => caps.join('+'))
    .join(' then ');
}

/** Combos the browser or OS keeps for itself; pages usually never see them. */
const RESERVED = new Set(['Ctrl+n', 'Ctrl+t', 'Ctrl+w', 'Ctrl+Shift+n', 'Ctrl+Shift+t', 'Ctrl+Shift+w', 'Ctrl+Tab', 'Ctrl+Shift+Tab', 'Alt+F4', 'Ctrl+Shift+i', 'F11', 'F12']);

export function isReservedBinding(binding: ShortcutBinding): boolean {
  return splitBinding(binding).some((stroke) => RESERVED.has(stroke) || /^Ctrl\+\d$/.test(stroke));
}
