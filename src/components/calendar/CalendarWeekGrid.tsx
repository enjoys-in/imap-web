'use client';

import React, { useEffect, useRef } from 'react';
import { CalendarEvent } from './types';
import { CalendarEventCard } from './CalendarEventCard';
import { useUserTimeInfo } from '@/hooks/useUserTimeInfo';
import { getUserTimeInfo } from '@/lib/timezoneUtils';
import { cn } from '@/lib/utils';
import { mondayIndex, useFirstDayOfWeek, weekDates, type FirstDayOfWeek } from '@/lib/calendarWeek';

interface CalendarWeekGridProps {
  events: CalendarEvent[];
  currentDate?: Date;
  onSlotClick: (dayIndex: number, hour: number, date?: Date) => void;
  onEventClick: (event: CalendarEvent) => void;
  onSelectDayHeader?: (dayIndex: number, date: Date) => void;
  pendingSlot?: { dayIndex: number; hour: number } | null;
}

function getWeekDays(referenceDate: Date, firstDay: FirstDayOfWeek) {
  const todayKey = new Date().toDateString();
  return weekDates(referenceDate, firstDay).map((d) => ({
    dayIndex: mondayIndex(d),
    date: d,
    label: `${d.getDate()} ${d.toLocaleDateString('en-US', { weekday: 'short' })}`,
    isToday: d.toDateString() === todayKey,
  }));
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);

function formatHour(h: number): string {
  const ampm = h >= 12 ? 'PM' : 'AM';
  const val = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${val < 10 ? `0${val}` : val}:00 ${ampm}`;
}

export function CalendarWeekGrid({
  events,
  currentDate = new Date(),
  onSlotClick,
  onEventClick,
  onSelectDayHeader,
  pendingSlot,
}: CalendarWeekGridProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const timeInfo = useUserTimeInfo();
  const firstDay = useFirstDayOfWeek();
  const days = React.useMemo(() => getWeekDays(currentDate, firstDay), [currentDate, firstDay]);

  const nowLineTop = (timeInfo?.decimalHour ?? 0) * 80;

  useEffect(() => {
    const targetScroll = Math.max(0, getUserTimeInfo().decimalHour * 80 - 180);
    const scroll = () => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = targetScroll;
      }
    };
    scroll();
    const raf = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={scrollContainerRef} className="flex-1 flex flex-col overflow-y-auto bg-white dark:bg-surface scroll-smooth">
      {/* Day Headers */}
      <div className="h-12 border-b border-neutral-200 dark:border-neutral-800 flex shrink-0 sticky top-0 bg-white/95 dark:bg-surface/95 backdrop-blur-xs z-30">
        <div className="w-20 sm:w-24 border-r border-neutral-200 dark:border-neutral-800 shrink-0 flex items-center justify-center text-[0.625rem] font-mono font-bold text-neutral-400 dark:text-neutral-500">
          {timeInfo?.tzAbbr}
        </div>
        <div className="flex-1 grid grid-cols-7">
          {days.map((day) => (
            <button
              key={day.dayIndex}
              onClick={() => onSelectDayHeader?.(day.dayIndex, day.date)}
              className={cn(
                'flex items-center justify-center text-xs font-semibold border-r border-neutral-200 dark:border-neutral-800 last:border-r-0 cursor-pointer hover:bg-neutral-100/60 dark:hover:bg-hover transition-colors',
                day.isToday ? 'text-accent-fg dark:text-accent-fg bg-accent/10 dark:bg-accent/20' : 'text-neutral-600 dark:text-neutral-400'
              )}
            >
              <span className={cn('px-2 sm:px-3 py-1 rounded-full transition-all text-[0.6875rem] sm:text-xs', day.isToday && 'border border-accent/40 bg-white dark:bg-neutral-900 shadow-2xs font-bold')}>
                {day.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Grid Canvas with Time Slots */}
      <div className="relative flex min-h-[1920px]">
        {/* Time Scale Column */}
        <div className="w-20 sm:w-24 border-r border-neutral-200 dark:border-neutral-800 shrink-0 relative">
          {HOURS.map((hour) => (
            <div key={hour} className="h-20 text-[0.6875rem] font-medium text-neutral-400 dark:text-neutral-500 pr-3 pt-2 text-right border-b border-neutral-100 dark:border-neutral-850">
              {formatHour(hour)}
            </div>
          ))}
          {/* Current Time Floating Pill Badge */}
          {timeInfo && (
            <div className="absolute right-2 -translate-y-1/2 z-30 pointer-events-none" style={{ top: `${nowLineTop}px` }}>
              <div className="px-2 py-0.5 rounded-md bg-accent text-white font-mono text-[0.6875rem] font-bold shadow-md flex items-center gap-1.5">
                <span>{timeInfo.formattedTime}</span>
              </div>
            </div>
          )}
        </div>

        {/* 7 Day Columns Canvas */}
        <div className="flex-1 grid grid-cols-7 relative">
          {timeInfo && (
            <div className="absolute left-0 right-0 z-20 pointer-events-none grid grid-cols-7" style={{ top: `${nowLineTop}px` }}>
              {days.map((day) => (
                <div key={day.dayIndex} className="relative flex items-center h-0">
                  <div
                    className={cn(
                      'w-full border-b-2',
                      day.isToday ? 'border-solid border-accent' : 'border-dotted border-accent/50'
                    )}
                  />
                </div>
              ))}
            </div>
          )}

          {days.map((day) => {
            const dayEvents = events.filter((e) => {
              if (e.startUtc) {
                const ed = new Date(e.startUtc);
                return (
                  ed.getFullYear() === day.date.getFullYear() &&
                  ed.getMonth() === day.date.getMonth() &&
                  ed.getDate() === day.date.getDate()
                );
              }
              return e.dayIndex === day.dayIndex;
            });
            return (
              <div
                key={day.dayIndex}
                className={cn('relative border-r border-neutral-200 dark:border-neutral-800 last:border-r-0', day.isToday && 'bg-accent/10 dark:bg-accent/20')}
              >
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    onClick={() => onSlotClick(day.dayIndex, hour, day.date)}
                    className="h-20 border-b border-neutral-100 dark:border-neutral-850 hover:bg-neutral-50/60 dark:hover:bg-hover transition-colors cursor-pointer"
                  />
                ))}
                {dayEvents.map((evt) => (
                  <CalendarEventCard key={evt.id} event={evt} startHourOffset={0} onClick={onEventClick} />
                ))}
                {pendingSlot && pendingSlot.dayIndex === day.dayIndex && (
                  <div
                    className="absolute left-1 right-1 rounded-xl p-2.5 border-2 border-dashed border-accent/40 bg-accent/10 dark:bg-accent/20 text-blue-900 dark:text-blue-200 z-10 flex flex-col justify-between pointer-events-none shadow-xs"
                    style={{
                      top: `${pendingSlot.hour * 80 + 2}px`,
                      height: '76px',
                    }}
                  >
                    <div>
                      <h4 className="text-xs font-bold leading-snug">No title</h4>
                      <span className="text-[0.6875rem] font-medium opacity-75 block mt-0.5">No time</span>
                    </div>
                    <div className="text-[0.625rem] opacity-75 font-medium">No Participant</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
