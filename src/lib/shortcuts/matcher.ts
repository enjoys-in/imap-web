import { splitBinding } from './keys';
import type { ShortcutActionId, ShortcutBindingMap } from './types';

/** How long the second key of a sequence such as `g i` may follow the first. */
export const SEQUENCE_TIMEOUT_MS = 1200;

export type MatchResult =
  | { type: 'match'; actionId: ShortcutActionId }
  /** First key of a sequence: swallow it and wait for the next one. */
  | { type: 'pending' }
  | { type: 'none' };

export interface ShortcutMatcher {
  /** Feed one canonical stroke (see strokeFromEvent) with the time it happened. */
  feed: (stroke: string, now: number) => MatchResult;
  reset: () => void;
}

/**
 * A small state machine over the bindings. Pure apart from the pending first
 * stroke it remembers between calls.
 */
export function createShortcutMatcher(bindings: ShortcutBindingMap): ShortcutMatcher {
  const exact = new Map<string, ShortcutActionId>();
  const prefixes = new Set<string>();
  for (const [id, list] of Object.entries(bindings) as [ShortcutActionId, string[]][]) {
    for (const binding of list) {
      const strokes = splitBinding(binding);
      if (strokes.length === 0) continue;
      const key = strokes.join(' ');
      if (!exact.has(key)) exact.set(key, id);
      if (strokes.length > 1) prefixes.add(strokes[0]);
    }
  }

  let pending: { stroke: string; at: number } | null = null;

  return {
    feed(stroke, now) {
      if (pending && now - pending.at <= SEQUENCE_TIMEOUT_MS) {
        const action = exact.get(`${pending.stroke} ${stroke}`);
        pending = null;
        if (action) return { type: 'match', actionId: action };
      }
      pending = null;
      if (prefixes.has(stroke)) {
        pending = { stroke, at: now };
        return { type: 'pending' };
      }
      const action = exact.get(stroke);
      return action ? { type: 'match', actionId: action } : { type: 'none' };
    },
    reset() {
      pending = null;
    },
  };
}
