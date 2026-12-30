'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, Video } from '@/components/ui/icons';
import { meetingLink, useUpcomingEvents, whenLabel } from '@/hooks/useUpcomingEvents';
import { cn } from '@/lib/utils';

/**
 * The next meeting, beside the search box: its title and when ("in 25 min",
 * "now"), opening the calendar; a Join button when its location is a meeting
 * link. Nothing when no meeting is coming up within a week.
 */
export function TopHeaderNextMeeting() {
  const { next, nextIsNow, now } = useUpcomingEvents();
  if (!next) return null;

  const when = whenLabel(next, now);
  const join = meetingLink(next);
  const soon = nextIsNow || new Date(next.startUtc).getTime() - now <= 15 * 60_000;

  return (
    <div className="hidden lg:flex items-center gap-1 shrink-0 max-w-[280px] min-w-0 mr-1">
      <Link
        href="/calendar"
        title={`${next.title} · ${when}${next.location ? ` · ${next.location}` : ''}`}
        className={cn(
          'h-8 pl-2 pr-2.5 rounded-md flex items-center gap-2 min-w-0 text-header-fg transition-colors',
          soon ? 'bg-header-fg/20 hover:bg-header-fg/25' : 'bg-header-fg/10 hover:bg-header-fg/15'
        )}
      >
        <span className="relative flex shrink-0">
          <Calendar className="w-4 h-4" />
          {soon && <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />}
        </span>
        <span className="min-w-0 flex flex-col leading-tight">
          <span className="truncate text-xs font-semibold">{next.title}</span>
          <span className="truncate text-[0.625rem] opacity-80">{nextIsNow ? 'Happening now' : when}</span>
        </span>
      </Link>
      {join && (
        <a
          href={join}
          target="_blank"
          rel="noopener noreferrer"
          title="Join the meeting"
          className="h-8 px-2 rounded-md flex items-center gap-1 text-xs font-semibold bg-accent text-white hover:bg-accent-hover transition-colors shrink-0"
        >
          <Video className="w-3.5 h-3.5" />
          <span>Join</span>
        </a>
      )}
    </div>
  );
}
