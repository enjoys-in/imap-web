'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  ChevronLeft,
  ChevronRight,
  Check,
  RefreshCw,
  ExternalLink,
  MapPin,
  Trash2,
} from '@/components/ui/icons';
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameDay,
  getDay,
} from 'date-fns';
import { getAppointments } from '@/lib/api/handlers/calendar';
import { getCachedAppointments } from '@/lib/idb/calendarAppointmentsDb';
import { useRightAppsStore } from '@/stores/useRightAppsStore';
import { useToastStore } from '@/stores/useToastStore';
import type { Appointment } from '@/types';
import { cn } from '@/lib/utils';

interface LocalMiniEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  start: string;
  end: string;
  color: string;
}

const LOCAL_EVENTS_KEY = 'airsend_mini_calendar_events_v1';

function loadLocalEvents(): LocalMiniEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_EVENTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalEvents(items: LocalMiniEvent[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(items));
  } catch {}
}

function formatAptTime(apt: Appointment): string {
  if (apt.isAllDay) return 'All day';
  try {
    return `${format(new Date(apt.startUtc), 'h:mm a')} – ${format(new Date(apt.endUtc), 'h:mm a')}`;
  } catch {
    return '';
  }
}

export function RightAppsCalendar() {
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [localEvents, setLocalEvents] = useState<LocalMiniEvent[]>(() => loadLocalEvents());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('15:00');

  const todos = useRightAppsStore((s) => s.todos);
  const toggleTodo = useRightAppsStore((s) => s.toggleTodo);
  const addToast = useToastStore((s) => s.addToast);

  const loadAppointments = useCallback(async (forceRefresh = false) => {
    setIsRefreshing(true);
    try {
      if (!forceRefresh) {
        const cached = await getCachedAppointments();
        if (cached.length > 0) setAppointments(cached);
      }
      // Read-only fetch from CalDev (no POST/writes).
      const live = await getAppointments(undefined, undefined, undefined, { force: forceRefresh });
      if (Array.isArray(live)) setAppointments(live);
    } catch {
      // Keep cached appointments when offline or unauthenticated
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getCachedAppointments()
      .then((cached) => {
        if (!cancelled && cached.length > 0) setAppointments(cached);
      })
      .catch(() => {});
    getAppointments()
      .then((live) => {
        if (!cancelled && Array.isArray(live)) setAppointments(live);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfMonth(currentMonth),
        end: endOfMonth(currentMonth),
      }),
    [currentMonth]
  );

  const leadingBlanks = useMemo(() => getDay(startOfMonth(currentMonth)), [currentMonth]);

  // Index event & due-task dates for subtle dots on the month grid
  const activeDayKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const apt of appointments) {
      try {
        keys.add(format(new Date(apt.startUtc), 'yyyy-MM-dd'));
      } catch {}
    }
    for (const ev of localEvents) {
      if (ev.date) keys.add(ev.date);
    }
    for (const t of todos) {
      if (t.dueDate && !t.completed) keys.add(t.dueDate);
    }
    return keys;
  }, [appointments, localEvents, todos]);

  const selectedKey = format(selectedDate, 'yyyy-MM-dd');

  const dayAppointments = useMemo(
    () =>
      appointments
        .filter((apt) => {
          try {
            return isSameDay(new Date(apt.startUtc), selectedDate);
          } catch {
            return false;
          }
        })
        .sort((a, b) => new Date(a.startUtc).getTime() - new Date(b.startUtc).getTime()),
    [appointments, selectedDate]
  );

  const dayLocalEvents = useMemo(
    () => localEvents.filter((ev) => ev.date === selectedKey),
    [localEvents, selectedKey]
  );

  const dayTodos = useMemo(
    () => todos.filter((t) => t.dueDate === selectedKey),
    [todos, selectedKey]
  );

  const handleAddLocalEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const [hh, mm] = newTime.split(':').map((n) => Number.parseInt(n, 10));
    const startObj = new Date(selectedDate);
    startObj.setHours(Number.isNaN(hh) ? 15 : hh, Number.isNaN(mm) ? 0 : mm, 0, 0);
    const endObj = new Date(startObj.getTime() + 3600_000);

    const created: LocalMiniEvent = {
      id: `local-ev-${Date.now()}`,
      date: selectedKey,
      title: newTitle.trim(),
      start: format(startObj, 'h:mm a'),
      end: format(endObj, 'h:mm a'),
      color: 'var(--accent)',
    };
    const next = [...localEvents, created];
    setLocalEvents(next);
    saveLocalEvents(next);
    setNewTitle('');
    setIsAdding(false);
    addToast({ title: 'Reminder saved locally', description: `${created.title} on ${format(selectedDate, 'MMM d')}.`, type: 'success' });
  };

  const handleDeleteLocalEvent = (id: string) => {
    const next = localEvents.filter((ev) => ev.id !== id);
    setLocalEvents(next);
    saveLocalEvents(next);
  };

  const totalDayItems = dayAppointments.length + dayLocalEvents.length + dayTodos.length;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden text-xs text-neutral-800 dark:text-neutral-200">
      {/* Month Navigation */}
      <div className="p-2.5 border-b border-neutral-200/80 dark:border-neutral-800/80 flex items-center justify-between gap-2 shrink-0">
        <span className="font-bold text-neutral-900 dark:text-white truncate">
          {format(currentMonth, 'MMMM yyyy')}
        </span>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => void loadAppointments(true)}
            disabled={isRefreshing}
            className="p-1 rounded hover:bg-neutral-200/60 dark:hover:bg-hover cursor-pointer text-neutral-500 disabled:opacity-50"
            title="Refresh calendar"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isRefreshing && 'animate-spin')} />
          </button>
          <button
            type="button"
            onClick={() => {
              const today = new Date();
              setCurrentMonth(today);
              setSelectedDate(today);
            }}
            className="px-1.5 py-0.5 rounded text-[0.625rem] font-semibold hover:bg-neutral-200/60 dark:hover:bg-hover cursor-pointer text-accent-fg"
            title="Jump to today"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="p-1 rounded hover:bg-neutral-200/60 dark:hover:bg-hover cursor-pointer text-neutral-500"
            title="Previous month"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-1 rounded hover:bg-neutral-200/60 dark:hover:bg-hover cursor-pointer text-neutral-500"
            title="Next month"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <Link
            href="/calendar"
            className="p-1 rounded hover:bg-neutral-200/60 dark:hover:bg-hover text-neutral-500 hover:text-accent-fg"
            title="Open full Calendar"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Mini Calendar Grid */}
      <div className="p-2.5 border-b border-neutral-200/80 dark:border-neutral-800/80 shrink-0">
        <div className="grid grid-cols-7 gap-1 text-center text-[0.625rem] font-semibold text-neutral-400 mb-1">
          <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {Array.from({ length: leadingBlanks }).map((_, i) => (
            <div key={`blank-${i}`} className="h-6" />
          ))}
          {days.map((day) => {
            const key = format(day, 'yyyy-MM-dd');
            const isSelected = isSameDay(day, selectedDate);
            const isToday = isSameDay(day, new Date());
            const hasItems = activeDayKeys.has(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDate(day)}
                className={cn(
                  'h-7 w-full rounded flex flex-col items-center justify-center cursor-pointer transition-colors text-[0.6875rem] relative',
                  isSelected
                    ? 'bg-accent text-white font-bold shadow-2xs'
                    : isToday
                    ? 'border border-accent text-accent-fg font-semibold'
                    : 'hover:bg-neutral-200/60 dark:hover:bg-hover text-neutral-700 dark:text-neutral-300'
                )}
              >
                <span className="leading-none">{format(day, 'd')}</span>
                {hasItems && (
                  <span
                    className={cn(
                      'w-1 h-1 rounded-full mt-0.5',
                      isSelected ? 'bg-white' : 'bg-accent'
                    )}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Agenda Header & Add button */}
      <div className="px-3 py-2 flex items-center justify-between shrink-0">
        <span className="font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5 truncate">
          <CalendarIcon className="w-3.5 h-3.5 text-accent-fg shrink-0" />
          <span className="truncate">{format(selectedDate, 'EEE, MMM d')}</span>
        </span>
        <button
          type="button"
          onClick={() => setIsAdding((v) => !v)}
          className="p-1 rounded hover:bg-neutral-200/60 dark:hover:bg-hover text-accent-fg cursor-pointer shrink-0"
          title="Add local quick reminder"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Add Local Reminder Form */}
      {isAdding && (
        <form
          onSubmit={handleAddLocalEvent}
          className="p-2.5 mx-2 mb-2 rounded-lg border border-neutral-300/80 dark:border-neutral-700/80 bg-white/70 dark:bg-elevated/70 space-y-2 shrink-0"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Quick local reminder..."
            className="w-full h-7 px-2 rounded border border-neutral-300/80 dark:border-neutral-600 bg-white/80 dark:bg-canvas/80 text-xs focus:outline-none focus:border-accent"
            autoFocus
          />
          <div className="flex items-center justify-between gap-2">
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="h-6 px-1.5 rounded border border-neutral-300/80 dark:border-neutral-600 bg-white/80 dark:bg-canvas/80 text-[0.6875rem]"
            />
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-2 py-0.5 rounded text-[0.6875rem] text-neutral-500 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!newTitle.trim()}
                className="px-2.5 py-0.5 bg-accent hover:bg-accent-hover text-white rounded text-[0.6875rem] font-medium disabled:opacity-40 cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Agenda List (CalDev Appointments + Local Reminders + Due Tasks) */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1.5">
        {dayAppointments.map((apt) => (
          <div
            key={apt.id}
            className="p-2.5 rounded-lg border border-neutral-200/80 dark:border-neutral-800/80 bg-white/60 dark:bg-elevated/60 hover:border-accent transition-colors shadow-2xs space-y-1"
          >
            <div className="flex items-center gap-1.5 font-semibold text-neutral-900 dark:text-neutral-100">
              <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
              <span className="truncate">{apt.title || 'Untitled event'}</span>
            </div>
            <div className="flex items-center gap-1 text-[0.6875rem] text-neutral-500 dark:text-neutral-400 pl-3.5">
              <Clock className="w-3 h-3 shrink-0" />
              <span>{formatAptTime(apt)}</span>
            </div>
            {apt.location && (
              <div className="flex items-center gap-1 text-[0.6875rem] text-neutral-500 dark:text-neutral-400 pl-3.5 truncate">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{apt.location}</span>
              </div>
            )}
          </div>
        ))}

        {dayLocalEvents.map((ev) => (
          <div
            key={ev.id}
            className="group p-2.5 rounded-lg border border-neutral-200/80 dark:border-neutral-800/80 bg-white/60 dark:bg-elevated/60 hover:border-accent transition-colors shadow-2xs"
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-neutral-900 dark:text-neutral-100 min-w-0">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: ev.color }} />
                <span className="truncate">{ev.title}</span>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteLocalEvent(ev.id)}
                className="opacity-0 group-hover:opacity-100 p-0.5 text-neutral-400 hover:text-red-500 cursor-pointer shrink-0"
                title="Delete reminder"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
            <div className="flex items-center gap-1 text-[0.6875rem] text-neutral-500 dark:text-neutral-400 mt-1 pl-3.5">
              <Clock className="w-3 h-3 shrink-0" />
              <span>{ev.start} – {ev.end}</span>
              <span className="ml-auto text-[0.6rem] uppercase text-neutral-400">local</span>
            </div>
          </div>
        ))}

        {dayTodos.map((task) => (
          <button
            key={task.id}
            type="button"
            onClick={() => toggleTodo(task.id)}
            className="w-full text-left p-2 rounded-lg border border-neutral-200/80 dark:border-neutral-800/80 bg-white/60 dark:bg-elevated/60 hover:border-accent transition-colors flex items-center gap-2 cursor-pointer"
          >
            <span
              className={cn(
                'w-4 h-4 rounded border flex items-center justify-center shrink-0',
                task.completed ? 'bg-accent border-accent text-white' : 'border-neutral-400 dark:border-neutral-600'
              )}
            >
              {task.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
            </span>
            <span className={cn('truncate text-[0.6875rem]', task.completed && 'line-through text-neutral-400')}>
              {task.title}
            </span>
          </button>
        ))}

        {totalDayItems === 0 && (
          <div className="h-24 flex items-center justify-center text-neutral-400 text-center px-3">
            <p>No events or due tasks for {format(selectedDate, 'MMM d')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
