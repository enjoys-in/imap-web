'use client';

import React from 'react';
import { Hourglass } from '@/components/ui/icons';
import { useComposeStore } from '@/stores/useComposeStore';
import { FOLLOW_UP_DAY_OPTIONS } from '@/lib/followUps';
import { cn } from '@/lib/utils';
import { ThemedSelect } from '@/components/ui/ThemedSelect';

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
      <ThemedSelect
        value={days ?? 0}
        options={[
          { value: 0, label: 'Off' },
          ...FOLLOW_UP_DAY_OPTIONS.map((d) => ({ value: d, label: `in ${d} ${d === 1 ? 'day' : 'days'}` })),
        ]}
        onChange={(next) => updateFields({ remindNoReplyDays: Number(next) || null })}
        aria-label="Remind me if no reply"
        className="h-6 px-1.5 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-elevated text-[0.6875rem]"
      />
    </label>
  );
}
