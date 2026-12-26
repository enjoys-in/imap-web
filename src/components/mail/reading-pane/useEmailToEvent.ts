'use client';

import { useCallback, useState } from 'react';
import { createAppointment } from '@/lib/api/handlers/calendar';
import { useCalendarsStore } from '@/stores/useCalendarsStore';
import { useToastStore } from '@/stores/useToastStore';
import type { CalendarEvent } from '@/components/calendar/types';
import type { MailMessage, MailMessageMetadata } from '@/types';

/** "Create event from email": the modal's open state and its save handler. */
export function useEmailToEvent(email: MailMessage | MailMessageMetadata) {
  const [isOpen, setIsOpen] = useState(false);
  const addToast = useToastStore((s) => s.addToast);
  const reloadCalendars = useCalendarsStore((s) => s.load);

  const save = useCallback(
    async (event: Partial<CalendarEvent>) => {
      try {
        const now = new Date();
        const startHour = event.startHour ?? 10;
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(startHour), (startHour % 1) * 60);
        const end = new Date(start.getTime() + (event.durationHours || 1) * 3_600_000);
        await createAppointment({
          title: event.title || email.subject || 'Meeting',
          startUtc: start.toISOString(),
          endUtc: end.toISOString(),
          location: event.location || '',
          notes: event.description || `Converted from email: "${email.subject}"\nFrom: ${email.fromName} <${email.fromAddress}>`,
          attendees: [email.fromAddress],
        });
        addToast({ title: 'Event created', description: `"${event.title || email.subject}" was added to your calendar.`, type: 'success' });
        reloadCalendars({ force: true }).catch(() => {});
        setIsOpen(false);
      } catch (err) {
        addToast({
          title: 'Failed to create event',
          description: err instanceof Error ? err.message : 'Could not schedule event.',
          type: 'error',
        });
      }
    },
    [email, addToast, reloadCalendars]
  );

  return { isOpen, open: () => setIsOpen(true), close: () => setIsOpen(false), save };
}
