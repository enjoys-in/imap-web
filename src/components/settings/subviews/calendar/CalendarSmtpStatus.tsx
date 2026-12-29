'use client';

import React from 'react';
import { Mail } from '@/components/ui/icons';
import type { UserCalendar } from '@/lib/api/handlers/calendar';
import { CalendarDeliveryBadge } from '@/components/calendar/CalendarDeliveryBadge';
import { useMailDelivery } from '@/hooks/settings/useMailDelivery';
import { deliveryDescription } from '@/lib/calendarDelivery';
import { SETTINGS_BUTTON_CLASS, SettingsField } from '@/components/settings/ui';

interface CalendarSmtpStatusProps {
  calendar: UserCalendar;
  onConfigure: (calendar: UserCalendar) => void;
}

export function CalendarSmtpStatus({ calendar, onConfigure }: CalendarSmtpStatusProps) {
  const { delivery } = useMailDelivery(calendar.id);
  return (
    <SettingsField
      label="Invitation emails"
      description={delivery ? deliveryDescription(delivery) : 'How invitations, updates and replies reach your guests.'}
    >
      <div className="flex items-center gap-2">
        <CalendarDeliveryBadge calendarId={calendar.id} variant="pill" />
        <button type="button" onClick={() => onConfigure(calendar)} className={SETTINGS_BUTTON_CLASS}>
          <Mail className="w-3.5 h-3.5" />
          <span>{delivery?.route ? 'Change' : 'Set up'}</span>
        </button>
      </div>
    </SettingsField>
  );
}
