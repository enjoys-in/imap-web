'use client';

import { create } from 'zustand';

export interface QueuedOutgoingMail {
  id: string;
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  bodyText: string;
  bodyHtml: string;
  replyToMessageId?: string;
  createdAt: string;
  scheduledFor?: string; // ISO string when scheduled
  status: 'outbox' | 'scheduled';
  lastError?: string;
}

const STORAGE_KEY = 'airsend_mail_queues_v1';

interface OutboxState {
  items: QueuedOutgoingMail[];
  isModalOpen: boolean;
  activeTab: 'scheduled' | 'outbox';
  openModal: (tab?: 'scheduled' | 'outbox') => void;
  closeModal: () => void;
  enqueueOutbox: (mail: Omit<QueuedOutgoingMail, 'id' | 'createdAt' | 'status'>) => void;
  scheduleMail: (mail: Omit<QueuedOutgoingMail, 'id' | 'createdAt' | 'status'> & { scheduledFor: string }) => void;
  rescheduleMail: (id: string, scheduledFor: string) => void;
  removeItem: (id: string) => void;
  markError: (id: string, lastError: string) => void;
}

function load(): QueuedOutgoingMail[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function save(items: QueuedOutgoingMail[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {}
}

export const useOutboxStore = create<OutboxState>((set) => ({
  items: load(),
  isModalOpen: false,
  activeTab: 'scheduled',
  openModal: (tab = 'scheduled') => set({ isModalOpen: true, activeTab: tab }),
  closeModal: () => set({ isModalOpen: false }),
  enqueueOutbox: (mail) =>
    set((s) => {
      const next: QueuedOutgoingMail[] = [
        { ...mail, id: `out-${Date.now()}`, createdAt: new Date().toISOString(), status: 'outbox' },
        ...s.items,
      ];
      save(next);
      return { items: next };
    }),
  scheduleMail: (mail) =>
    set((s) => {
      const next: QueuedOutgoingMail[] = [
        { ...mail, id: `sch-${Date.now()}`, createdAt: new Date().toISOString(), status: 'scheduled' },
        ...s.items,
      ];
      save(next);
      return { items: next };
    }),
  rescheduleMail: (id, scheduledFor) =>
    set((s) => {
      const next = s.items.map((x) => (x.id === id ? { ...x, scheduledFor, status: 'scheduled' as const } : x));
      save(next);
      return { items: next };
    }),
  removeItem: (id) =>
    set((s) => {
      const next = s.items.filter((x) => x.id !== id);
      save(next);
      return { items: next };
    }),
  markError: (id, lastError) =>
    set((s) => {
      const next = s.items.map((x) => (x.id === id ? { ...x, lastError, status: 'outbox' as const } : x));
      save(next);
      return { items: next };
    }),
}));
