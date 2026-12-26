'use client';

import React from 'react';
import { CalendarPlus } from '@/components/ui/icons';

interface CalendarMissingBannerProps {
  isCalendarAdded: boolean;
  activeEmail?: string;
  isUserNotFound: boolean;
  calendarsError: string | null;
  onboardingLoading: boolean;
  onOnboardUser: () => void;
  onReload: () => void;
}

export function CalendarMissingBanner({
  isCalendarAdded,
  activeEmail,
  isUserNotFound,
  calendarsError,
  onboardingLoading,
  onOnboardUser,
}: CalendarMissingBannerProps) {
  // If calendar is already added/configured for this account, DO NOT SHOW missing banner!
  if (isCalendarAdded) {
    return null;
  }

  // Only show when calendar is missing or user needs onboarding
  if (!isUserNotFound && !calendarsError) {
    return null;
  }

  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs border-b bg-accent/10 dark:bg-accent/20 text-blue-900 dark:text-blue-100 border-accent/40 dark:border-accent/40 animate-in fade-in duration-200"
    >
      <div className="flex items-center gap-2.5">
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-accent/10 dark:bg-accent/20 text-accent-fg dark:text-accent-fg font-bold shrink-0">
          <CalendarPlus className="w-3.5 h-3.5" />
        </span>
        <div>
          <span className="font-semibold">
            {activeEmail ? `No calendar configured for ${activeEmail}` : 'Calendar Setup Required'}
          </span>
          <span className="text-accent-fg dark:text-accent-fg ml-1.5 hidden sm:inline">
            — Add a calendar to create schedules, meetings, and sync events.
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={onboardingLoading}
          onClick={onOnboardUser}
          className="px-3.5 py-1.5 rounded-md font-semibold bg-accent hover:bg-accent-hover text-white transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
        >
          {onboardingLoading ? 'Starting...' : 'Start Using Calendar'}
        </button>
      </div>
    </div>
  );
}
