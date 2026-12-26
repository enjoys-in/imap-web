'use client';

import { create } from 'zustand';
import type { MailMessageMetadata } from '@/types';

interface QuickEventState {
  isOpen: boolean;
  email: MailMessageMetadata | null;
  open: (email?: MailMessageMetadata | null) => void;
  close: () => void;
}

export const useQuickEventStore = create<QuickEventState>((set) => ({
  isOpen: false,
  email: null,
  open: (email = null) => set({ isOpen: true, email }),
  close: () => set({ isOpen: false, email: null }),
}));
