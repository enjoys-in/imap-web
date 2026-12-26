import { normalizeBinding, splitBinding } from './keys';
import { SHORTCUT_ACTIONS, getShortcutPreset } from './registry';
import type {
  ShortcutActionId,
  ShortcutBinding,
  ShortcutBindingMap,
  ShortcutConflict,
  ShortcutOverrides,
  ShortcutPresetId,
} from './types';

/** Preset bindings with the user's overrides applied. */
export function resolveBindings(presetId: ShortcutPresetId, overrides: ShortcutOverrides): ShortcutBindingMap {
  const base = getShortcutPreset(presetId).bindings;
  const out = {} as ShortcutBindingMap;
  for (const { id } of SHORTCUT_ACTIONS) out[id] = (overrides[id] ?? base[id]).map(normalizeBinding);
  return out;
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Stores only what differs from the preset, so preset updates still reach untouched actions. */
export function toOverrides(
  presetId: ShortcutPresetId,
  current: ShortcutOverrides,
  changes: Partial<ShortcutBindingMap>
): ShortcutOverrides {
  const base = getShortcutPreset(presetId).bindings;
  const next: ShortcutOverrides = { ...current };
  for (const [id, list] of Object.entries(changes) as [ShortcutActionId, ShortcutBinding[]][]) {
    const clean = [...new Set(list.map(normalizeBinding).filter(Boolean))];
    if (sameList(clean, base[id].map(normalizeBinding))) delete next[id];
    else next[id] = clean;
  }
  return next;
}

function overlap(a: ShortcutBinding, b: ShortcutBinding): ShortcutConflict['kind'] | null {
  if (a === b) return 'same';
  const sa = splitBinding(a);
  const sb = splitBinding(b);
  if (sa.length !== sb.length && sa[0] === sb[0]) return 'prefix';
  return null;
}

/** Other actions whose bindings clash with `binding`. */
export function findConflicts(
  bindings: ShortcutBindingMap,
  binding: ShortcutBinding,
  exceptAction?: ShortcutActionId
): ShortcutConflict[] {
  const target = normalizeBinding(binding);
  const out: ShortcutConflict[] = [];
  for (const { id } of SHORTCUT_ACTIONS) {
    if (id === exceptAction) continue;
    for (const other of bindings[id]) {
      const kind = overlap(target, other);
      if (kind) out.push({ actionId: id, binding: other, kind });
    }
  }
  return out;
}

/** Every clash in the current map, keyed by the action that has it. */
export function findAllConflicts(bindings: ShortcutBindingMap): Map<ShortcutActionId, ShortcutConflict[]> {
  const out = new Map<ShortcutActionId, ShortcutConflict[]>();
  for (const { id } of SHORTCUT_ACTIONS) {
    const clashes = bindings[id].flatMap((b) => findConflicts(bindings, b, id));
    if (clashes.length > 0) out.set(id, clashes);
  }
  return out;
}

export type ConflictResolution = 'clear' | 'swap';

export interface ShortcutAssignment {
  actionId: ShortcutActionId;
  binding: ShortcutBinding;
  /** `replace` makes it the only binding; `add` keeps the existing ones. */
  mode: 'replace' | 'add';
  /** What to do with actions that already use the keys. */
  resolution: ConflictResolution;
}

/**
 * The binding lists that change when a key is assigned. Clashing actions lose
 * the clashing keys; with `swap` they also take over what the action had.
 */
export function planAssignment(bindings: ShortcutBindingMap, assignment: ShortcutAssignment): Partial<ShortcutBindingMap> {
  const { actionId, mode, resolution } = assignment;
  const binding = normalizeBinding(assignment.binding);
  const previous = bindings[actionId];
  const changes: Partial<ShortcutBindingMap> = {
    [actionId]: mode === 'replace' ? [binding] : [...new Set([...previous, binding])],
  };
  const conflicts = findConflicts(bindings, binding, actionId);
  // Only the first clashing action can take the old keys, or they would clash again.
  const swapTarget = resolution === 'swap' && mode === 'replace' ? conflicts[0]?.actionId : undefined;
  for (const id of new Set(conflicts.map((c) => c.actionId))) {
    const lost = new Set(conflicts.filter((c) => c.actionId === id).map((c) => c.binding));
    const kept = bindings[id].filter((b) => !lost.has(b));
    const handedOver = id === swapTarget ? previous.filter((b) => b !== binding) : [];
    const free = handedOver.filter((b) => findConflicts(bindings, b, actionId).every((c) => c.actionId === id));
    changes[id] = [...new Set([...kept, ...free])];
  }
  return changes;
}
