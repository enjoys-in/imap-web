'use client';

import React from 'react';
import { Hourglass } from '@/components/ui/icons';
import { useComposeStore } from '@/stores/useComposeStore';
import { FOLLOW_UP_DAY_OPTIONS } from '@/lib/followUps';
import { cn } from '@/lib/utils';

/** "Remind me if no reply in N days" for the message being written. */
export function ComposeFollowUpToggle() {
  const days = useComposeStore((s) => s.remindNoReplyDays);
  const updateFields = useComposeStore((s) => s.updateFields);

  return (
    <label
      className={cn(
        'flex items-center gap-1.5 text-[0.6875rem] select-none',
        days ? 'text-accent-fg' : 'text-neutral-500 dark:text-neutral-400'
      )}
      title="If nobody replies in time, it shows up under Waiting on and you get a reminder."
    >
      <Hourglass className="w-3.5 h-3.5" />
      <span className="hidden sm:inline">Remind me if no reply</span>
      <select
        value={days ?? 0}
        onChange={(e) => updateFields({ remindNoReplyDays: Number(e.target.value) || null })}
        className="h-6 px-1 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-elevated text-[0.6875rem] cursor-pointer"
      >
        <option value={0}>Off</option>
        {FOLLOW_UP_DAY_OPTIONS.map((d) => (
          <option key={d} value={d}>
            in {d} {d === 1 ? 'day' : 'days'}
          </option>
        ))}
      </select>
    </label>
  );
}
