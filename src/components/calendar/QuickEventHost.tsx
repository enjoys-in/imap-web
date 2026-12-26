'use client';

import React, { useMemo } from 'react';
import { saveQuickEvent } from '@/lib/quickActions';
import { useQuickEventStore } from '@/stores/useQuickEventStore';
import { CreateScheduleModal } from './CreateScheduleModal';
import type { CalendarEvent } from './types';

export function QuickEventHost() {
  const { isOpen, email, close } = useQuickEventStore();
  const nextHour = (new Date().getHours() + 1) % 24;
  const seed = useMemo(
    () =>
      email
        ? ({
            title: email.subject,
            description: `From email: "${email.subject}"\n${email.fromName} <${email.fromAddress}>`,
            startHour: nextHour,
            durationHours: 1,
          } as CalendarEvent)
        : null,
    [email, nextHour]
  );
  if (!isOpen) return null;
  return (
    <CreateScheduleModal
      open
      initialEvent={seed}
      initialHour={nextHour}
      onClose={close}
      onSave={(event) => void saveQuickEvent(event, email)}
    />
  );
}
