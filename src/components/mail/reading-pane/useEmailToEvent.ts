'use client';

import { useCallback } from 'react';
import { useQuickEventStore } from '@/stores/useQuickEventStore';
import type { MailMessage, MailMessageMetadata } from '@/types';

export function useEmailToEvent(email: MailMessage | MailMessageMetadata) {
  const openEvent = useQuickEventStore((s) => s.open);
  return { open: useCallback(() => openEvent(email), [openEvent, email]) };
}
