'use client';

import React from 'react';
import { Calendar, CheckSquare, FileText, Users } from '@/components/ui/icons';
import { useRightAppsStore, RightAppId } from '@/stores/useRightAppsStore';
import { cn } from '@/lib/utils';
import { useUpcomingEvents } from '@/hooks/useUpcomingEvents';

interface RightAppItem {
  id: RightAppId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const APPS: RightAppItem[] = [
  { id: 'calendar', label: 'Calendar / My Day', icon: Calendar },
  { id: 'todo', label: 'To Do', icon: CheckSquare },
  { id: 'notes', label: 'Sticky Notes', icon: FileText },
  { id: 'contacts', label: 'Contacts', icon: Users },
];

export function RightAppsRail() {
  const activeApp = useRightAppsStore((s) => s.activeApp);
  const toggleApp = useRightAppsStore((s) => s.toggleApp);
  // A dot on Calendar / My Day while something is still on today.
  const leftToday = useUpcomingEvents().todayRemaining.length;

  return (
    <aside data-ui="right-rail" className="hidden md:flex w-10 bg-neutral-100 dark:bg-surface border-l border-neutral-200 dark:border-neutral-800 flex-col items-center py-2 shrink-0 select-none transition-colors z-20">
      <div className="flex flex-col items-center gap-2 w-full">
        {APPS.map(({ id, label: name, icon: Icon }) => {
          const isActive = activeApp === id;
          const hasToday = id === 'calendar' && leftToday > 0;
          const label = hasToday ? `${name} · ${leftToday} event${leftToday === 1 ? '' : 's'} left today` : name;
          return (
            <button
              key={id}
              data-ui="right-rail-item"
              data-active={isActive ? 'true' : 'false'}
              onClick={() => toggleApp(id)}
              title={label}
              className={cn(
                'w-7 h-7 flex items-center justify-center rounded transition-colors relative cursor-pointer group',
                isActive
                  ? 'text-accent-fg bg-neutral-200 dark:bg-neutral-800 shadow-xs'
                  : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-hover'
              )}
            >
              {isActive && (
                <span data-ui="active-bar" className="absolute right-0 top-1 bottom-1 w-0.5 bg-accent rounded-l" />
              )}
              <Icon className="w-4 h-4 transition-transform group-hover:scale-105" />
              {hasToday && (
                <span
                  aria-hidden
                  className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-accent ring-2 ring-neutral-100 dark:ring-surface"
                />
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
