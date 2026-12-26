'use client';

import React from 'react';
import { Calendar, Clock, Video, X } from '@/components/ui/icons';
import { useCalendarNotificationStore, type CalendarReminder } from '@/stores/useCalendarNotificationStore';
import { cn } from '@/lib/utils';

const SNOOZE_MINUTES = 5;
const SECONDARY_BUTTON =
  'px-2 py-0.5 text-[0.6875rem] rounded border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-hover text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer';

const joinUrl = ({ meetUrl, location }: CalendarReminder): string | undefined =>
  meetUrl || location?.match(/https?:\/\/\S+/i)?.[0];

export function MeetingReminderItem({ reminder }: { reminder: CalendarReminder }) {
  const dismiss = useCalendarNotificationStore((s) => s.dismissReminder);
  const snooze = useCalendarNotificationStore((s) => s.snoozeReminder);
  const url = joinUrl(reminder);

  return (
    <div
      className={cn(
        'p-3 transition-colors flex items-start gap-2.5 hover:bg-neutral-50 dark:hover:bg-hover',
        !reminder.isRead && 'bg-amber-500/5 dark:bg-amber-500/10'
      )}
    >
      <Calendar className="w-4 h-4 mt-0.5 shrink-0 text-emerald-500" />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 truncate">{reminder.title}</p>
        <p className="flex items-center gap-1.5 mt-0.5 text-[0.6875rem] text-amber-600 dark:text-amber-400 font-medium">
          <Clock className="w-3 h-3 shrink-0" />
          <span>{reminder.timeStr}</span>
        </p>
        {reminder.location && (
          <p className="flex items-center gap-1.5 mt-0.5 text-[0.6875rem] text-neutral-500 dark:text-neutral-400 min-w-0">
            <Video className="w-3 h-3 shrink-0 text-accent-fg" />
            <span className="truncate">{reminder.location}</span>
          </p>
        )}
        <div className="flex items-center gap-1.5 mt-2">
          {url && (
            <button
              type="button"
              onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
              className="px-2 py-0.5 text-[0.6875rem] rounded bg-emerald-700 hover:bg-emerald-800 text-white font-medium transition-colors cursor-pointer"
            >
              Join
            </button>
          )}
          <button type="button" onClick={() => snooze(reminder.id, SNOOZE_MINUTES)} className={SECONDARY_BUTTON}>
            Snooze {SNOOZE_MINUTES}m
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={() => dismiss(reminder.id)}
        className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-0.5 cursor-pointer"
        title="Dismiss"
        aria-label={`Dismiss ${reminder.title}`}
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
}
