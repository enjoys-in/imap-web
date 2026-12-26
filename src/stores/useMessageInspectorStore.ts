'use client';

import { create } from 'zustand';
import type { MailMessageMetadata } from '@/types';

export type InspectorTarget = Pick<MailMessageMetadata, 'id' | 'folderId' | 'subject' | 'fromAddress' | 'fromName'>;

interface MessageInspectorState {
  target: InspectorTarget | null;
  open: (target: InspectorTarget) => void;
  close: () => void;
}

/** Which message the "Message headers & source" inspector is showing, if any. */
export const useMessageInspectorStore = create<MessageInspectorState>((set) => ({
  target: null,
  open: (target) => set({ target }),
  close: () => set({ target: null }),
}));

/** Opens the inspector for a message. Usable outside React (context menus, reading pane, actions). */
export function openMessageInspector(message: InspectorTarget): void {
  const { id, folderId, subject, fromAddress, fromName } = message;
  useMessageInspectorStore.getState().open({ id, folderId, subject, fromAddress, fromName });
}
