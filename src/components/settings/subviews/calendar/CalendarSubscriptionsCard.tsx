'use client';

import React from 'react';
import { AlertTriangle, Link2, RefreshCw, Trash2 } from '@/components/ui/icons';
import { useCalendarSubscriptions } from '@/hooks/settings/useCalendarSubscriptions';
import type { CalendarSubscription } from '@/lib/api/handlers/calendarAdmin';
import { SETTINGS_BUTTON_CLASS, SettingsCard } from '@/components/settings/ui';
import { cn } from '@/lib/utils';
import { AddSubscriptionForm } from './AddSubscriptionForm';

function syncSummary(sub: CalendarSubscription): string {
  const when = sub.last_synced_at ? `Synced ${new Date(sub.last_synced_at).toLocaleString()}` : 'Not synced yet';
  return `${when} · ${sub.events_count} event${sub.events_count === 1 ? '' : 's'}`;
}

/** External calendars CalDev imports from .ics links, with a manual sync. */
export function CalendarSubscriptionsCard() {
  const { subscriptions, isLoading, error, add, isAdding, sync, syncingId, remove, removingId } =
    useCalendarSubscriptions();

  return (
    <SettingsCard
      title="Subscribed calendars"
      icon={Link2}
      description="Add a Google Calendar secret iCal address, an Outlook published ICS link, or any public .ics feed. Imported calendars are read-only."
    >
      <AddSubscriptionForm isAdding={isAdding} onAdd={add} />

      {isLoading ? (
        <div className="h-10 rounded bg-neutral-100 dark:bg-neutral-800/60 animate-pulse" aria-busy="true" />
      ) : error ? (
        <p className="text-[0.6875rem] text-red-600 dark:text-red-400">{error}</p>
      ) : subscriptions.length === 0 ? (
        <p className="text-[0.6875rem] text-neutral-500">No subscribed calendars.</p>
      ) : (
        subscriptions.map((sub) => (
          <div key={sub.id} className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="w-3 h-3 mt-0.5 rounded-sm shrink-0" style={{ backgroundColor: sub.color || '#6B7280' }} />
              <div className="min-w-0">
                <span className="font-semibold text-neutral-900 dark:text-neutral-100 block truncate">
                  {sub.display_name || 'Imported calendar'}
                </span>
                <span className="text-[0.6875rem] text-neutral-500 block truncate" title={sub.source_url}>
                  {sub.source_url}
                </span>
                <span className="text-[0.6875rem] text-neutral-500 block">{syncSummary(sub)}</span>
                {sub.last_error && (
                  <span className="text-[0.6875rem] text-amber-700 dark:text-amber-400 flex items-center gap-1 mt-0.5">
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span className="truncate">{sub.last_error}</span>
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button type="button" onClick={() => sync(sub.id)} disabled={syncingId === sub.id} className={SETTINGS_BUTTON_CLASS}>
                <RefreshCw className={cn('w-3.5 h-3.5', syncingId === sub.id && 'animate-spin')} />
                <span>{syncingId === sub.id ? 'Syncing…' : 'Sync now'}</span>
              </button>
              <button
                type="button"
                onClick={() => remove(sub.id)}
                disabled={removingId === sub.id}
                aria-label={`Remove ${sub.display_name}`}
                className={`${SETTINGS_BUTTON_CLASS} text-red-600 dark:text-red-400`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))
      )}
    </SettingsCard>
  );
}
