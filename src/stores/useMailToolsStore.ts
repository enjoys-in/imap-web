'use client';

import { create } from 'zustand';

/** Side views reachable from the folder sidebar. */
export type MailToolView = 'snoozed' | 'waiting' | 'newsletters' | 'muted' | 'screener';

interface MailToolsState {
  view: MailToolView | null;
  /** Views with something new since last opened (shows a dot in the sidebar). */
  attention: MailToolView[];
  open: (view: MailToolView) => void;
  close: () => void;
  notify: (view: MailToolView) => void;
}

export const useMailToolsStore = create<MailToolsState>((set) => ({
  view: null,
  attention: [],
  open: (view) => set((s) => ({ view, attention: s.attention.filter((v) => v !== view) })),
  close: () => set({ view: null }),
  notify: (view) => set((s) => (s.attention.includes(view) ? s : { attention: [...s.attention, view] })),
}));
