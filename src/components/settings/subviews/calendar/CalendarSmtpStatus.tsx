'use client';

import React from 'react';
import { AlertTriangle, CheckCircle2, Mail } from '@/components/ui/icons';
import type { UserCalendar } from '@/lib/api/handlers/calendar';
import { SETTINGS_BUTTON_CLASS, SettingsField } from '@/components/settings/ui';

interface CalendarSmtpStatusProps {
  calendar: UserCalendar;
  onConfigure: (calendar: UserCalendar) => void;
}

/** Whether the calendar has its own SMTP server for invitations, with a button to set it up. */
export function CalendarSmtpStatus({ calendar, onConfigure }: CalendarSmtpStatusProps) {
  return (
    <SettingsField
      label="Own SMTP server"
      description={
        calendar.hasByoSmtp
          ? `Sending as ${calendar.byoSmtpFrom || 'the configured address'}.`
          : 'Optional. Lets invitations come from your own address instead of the shared server.'
      }
    >
      <div className="flex items-center gap-2">
        {calendar.hasByoSmtp ? (
          <span className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Configured
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-[0.6875rem] font-medium text-amber-700 dark:text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5" />
            Not set
          </span>
        )}
        <button type="button" onClick={() => onConfigure(calendar)} className={SETTINGS_BUTTON_CLASS}>
          <Mail className="w-3.5 h-3.5" />
          <span>{calendar.hasByoSmtp ? 'Manage' : 'Set up'}</span>
        </button>
      </div>
    </SettingsField>
  );
}
