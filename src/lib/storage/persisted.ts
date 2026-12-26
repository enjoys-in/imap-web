/**
 * Small localStorage helpers for client stores. Safe during SSR and when
 * storage is unavailable (private mode, quota): reads fall back, writes no-op.
 */
export function readPersisted<T>(key: string, fallback: T, validate?: (value: unknown) => value is T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (validate) return validate(parsed) ? parsed : fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function writePersisted(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: keep working in memory.
  }
}

export const isArray = <T = unknown>(value: unknown): value is T[] => Array.isArray(value);
