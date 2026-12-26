'use client';

import React, { useState } from 'react';
import { Calendar, CalendarClock, Sun, Sunrise } from '@/components/ui/icons';
import { SNOOZE_PRESETS, formatSnoozeTime, type SnoozePreset } from '@/lib/snooze';
import { cn } from '@/lib/utils';

const ICONS: Record<SnoozePreset['id'], React.ComponentType<{ className?: string }>> = {
  'later-today': Sun,
  tomorrow: Sunrise,
  weekend: Calendar,
  'next-week': Calendar,
};

/** `YYYY-MM-DDTHH:mm` in local time, for <input type="datetime-local">. */
function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

interface SnoozeOptionsProps {
  onPick: (until: Date) => void;
  /** Smaller rows for nested/overflow menus. */
  dense?: boolean;
}

/** Snooze presets with their real wake times, plus a custom date & time. */
export function SnoozeOptions({ onPick, dense = false }: SnoozeOptionsProps) {
  // Menus mount when opened, so "now" is fixed for the life of the menu.
  const [now] = useState(() => new Date());
  const [customOpen, setCustomOpen] = useState(false);
  const [custom, setCustom] = useState(() => toLocalInput(SNOOZE_PRESETS[1].resolve(now)));
  const customDate = new Date(custom);
  const customValid = !Number.isNaN(customDate.getTime()) && customDate > now;
  const row = cn(
    'w-full flex items-center justify-between text-left rounded transition-colors cursor-pointer hover:bg-neutral-100 dark:hover:bg-hover',
    dense ? 'px-2 py-1 text-[0.6875rem]' : 'px-3 py-2 text-xs'
  );

  return (
    <div className="text-neutral-800 dark:text-neutral-200">
      {SNOOZE_PRESETS.map((preset) => {
        const Icon = ICONS[preset.id];
        const until = preset.resolve(now);
        return (
          <button key={preset.id} type="button" onClick={() => onPick(until)} className={row}>
            <span className="flex items-center gap-2">
              <Icon className="w-3.5 h-3.5 text-neutral-500" />
              <span>{preset.label}</span>
            </span>
            <span className="text-[0.625rem] text-neutral-400">{formatSnoozeTime(until, now)}</span>
          </button>
        );
      })}

      {!customOpen ? (
        <button type="button" onClick={() => setCustomOpen(true)} className={row}>
          <span className="flex items-center gap-2">
            <CalendarClock className="w-3.5 h-3.5 text-neutral-500" />
            <span>Pick date &amp; time</span>
          </span>
        </button>
      ) : (
        <div className={cn('flex items-center gap-1.5', dense ? 'px-2 py-1' : 'px-3 py-2')}>
          <input
            type="datetime-local"
            value={custom}
            min={toLocalInput(now)}
            onChange={(e) => setCustom(e.target.value)}
            className="flex-1 min-w-0 h-7 px-1.5 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-canvas text-[0.6875rem]"
          />
          <button
            type="button"
            disabled={!customValid}
            onClick={() => onPick(customDate)}
            className="h-7 px-2 rounded bg-accent hover:bg-accent-hover text-white text-[0.6875rem] font-semibold cursor-pointer disabled:opacity-50"
          >
            Snooze
          </button>
        </div>
      )}
    </div>
  );
}
