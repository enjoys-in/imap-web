'use client';

import { useSyncExternalStore } from 'react';

type Subscribe = (onChange: () => void) => () => void;

const noSubscription: Subscribe = () => () => undefined;

/**
 * Reads a browser-only value (feature support, permission…) without a
 * hydration mismatch: the server render and first paint use `serverValue`.
 */
export function useClientValue<T>(read: () => T, serverValue: T, subscribe: Subscribe = noSubscription): T {
  return useSyncExternalStore(subscribe, read, () => serverValue);
}
