'use client';

import { create } from 'zustand';
import type { ServerFilteringStatus } from '@/lib/api/handlers/mailFilters';

/**
 * Whether the signed-in account's server applies rules, junk lists, the
 * screener and muted conversations to new mail. Null until known, and when
 * the server has no filter support (the browser then filters while open).
 */
interface ServerFilteringState {
  status: ServerFilteringStatus | null;
  setStatus: (status: ServerFilteringStatus | null) => void;
}

export const useServerFilteringStore = create<ServerFilteringState>((set) => ({
  status: null,
  setStatus: (status) => set({ status }),
}));

/** True when the server filters new mail, so the browser must not filter it again. */
export const isServerFilteringActive = (): boolean => Boolean(useServerFilteringStore.getState().status?.enabled);
