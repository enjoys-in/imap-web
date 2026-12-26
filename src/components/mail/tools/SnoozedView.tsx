'use client';

import React, { useState } from 'react';
import { AlarmClock, CalendarClock, Inbox } from '@/components/ui/icons';
import { useSnoozeStore } from '@/stores/useSnoozeStore';
import { formatSnoozeTime } from '@/lib/snooze';
import { rescheduleSnooze, unsnoozeMessage } from '@/lib/snoozeActions';
import { SnoozeOptions } from '../snooze/SnoozeOptions';
import { ToolsEmptyState, ToolsRow, TOOL_BUTTON, TOOL_BUTTON_PRIMARY } from './ToolsPrimitives';

/** Every snoozed message with its wake time; reschedule or bring back now. */
export function SnoozedView() {
  const items = useSnoozeStore((s) => s.items);
  const [editing, setEditing] = useState<string | null>(null);

  if (items.length === 0) {
    return <ToolsEmptyState icon={AlarmClock} title="Nothing snoozed" hint="Snooze a message to hide it until a better time. It comes back to the top of its folder, unread." />;
  }

  return (
    <div className="space-y-2">
      {items.map((item) => {
        const key = `${item.folderId}:${item.id}`;
        const until = new Date(item.until);
        return (
          <ToolsRow
            key={key}
            title={item.message.subject || '(No subject)'}
            subtitle={item.message.fromName || item.message.fromAddress}
            meta={<span>Returns {formatSnoozeTime(until)}</span>}
            actions={
              <>
                <button type="button" className={TOOL_BUTTON} onClick={() => setEditing(editing === key ? null : key)}>
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>Reschedule</span>
                </button>
                <button type="button" className={TOOL_BUTTON_PRIMARY} onClick={() => void unsnoozeMessage(item)}>
                  <Inbox className="w-3.5 h-3.5" />
                  <span>Back to inbox</span>
                </button>
              </>
            }
          >
            {editing === key && (
              <div className="rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222] py-1">
                <SnoozeOptions
                  dense
                  onPick={(next) => {
                    setEditing(null);
                    void rescheduleSnooze(item, next);
                  }}
                />
              </div>
            )}
          </ToolsRow>
        );
      })}
    </div>
  );
}
