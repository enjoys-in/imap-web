'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  FileText,
  History,
  List,
  Pin,
  RotateCcw,
} from '@/components/ui/icons';
import { getAppointments } from '@/lib/api/handlers/calendar';
import { getCachedAppointments } from '@/lib/idb/calendarAppointmentsDb';
import {
  extractOutline,
  getAllBreadcrumbs,
  getBacklinks,
  type NotebookNote,
  type NotebookPlacement,
  type NotebookRevision,
} from '@/lib/notebookUtils';
import type { Appointment } from '@/types';
import { cn } from '@/lib/utils';

interface NotebookSidePanelProps {
  activeNote: NotebookNote | null;
  notes: Record<string, NotebookNote>;
  placements: NotebookPlacement[];
  width: number;
  onOpenDayNote: (date: Date) => void;
  onOpenNote: (noteId: string) => void;
  onJumpToLine: (line: number) => void;
  onInsertAgenda: (markdown: string) => void;
  onRestoreRevision: (noteId: string, revId: string) => void;
  onTogglePinRevision: (noteId: string, revId: string) => void;
}

export function NotebookSidePanel({
  activeNote,
  notes,
  placements,
  width,
  onOpenDayNote,
  onOpenNote,
  onJumpToLine,
  onInsertAgenda,
  onRestoreRevision,
  onTogglePinRevision,
}: NotebookSidePanelProps) {
  const [month, setMonth] = useState(() => new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [previewRev, setPreviewRev] = useState<NotebookRevision | null>(null);

  // Read-only CalDev fetch for day-note live agenda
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

  const dayNoteKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const n of Object.values(notes)) {
      if (!n.trashedAt && n.dayKey) keys.add(n.dayKey);
    }
    return keys;
  }, [notes]);

  const calendarDays = useMemo(() => {
    const mStart = startOfMonth(month);
    const mEnd = endOfMonth(month);
    return eachDayOfInterval({
      start: startOfWeek(mStart, { weekStartsOn: 1 }),
      end: endOfWeek(mEnd, { weekStartsOn: 1 }),
    });
  }, [month]);

  const activeDayKey = activeNote?.dayKey;
  const activeDayDate = useMemo(() => {
    if (!activeDayKey) return new Date();
    const parsed = new Date(`${activeDayKey}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }, [activeDayKey]);

  const agendaItems = useMemo(() => {
    return appointments
      .filter((apt) => {
        try {
          return isSameDay(new Date(apt.startUtc), activeDayDate);
        } catch {
          return false;
        }
      })
      .sort((a, b) => new Date(a.startUtc).getTime() - new Date(b.startUtc).getTime());
  }, [appointments, activeDayDate]);

  const outline = useMemo(
    () => (activeNote ? extractOutline(activeNote.content) : []),
    [activeNote]
  );
  const backlinks = useMemo(
    () => (activeNote ? getBacklinks(Object.values(notes), activeNote) : []),
    [notes, activeNote]
  );
  const allPaths = useMemo(
    () => (activeNote ? getAllBreadcrumbs(placements, notes, activeNote.id) : []),
    [placements, notes, activeNote]
  );

  const handleInsertAgenda = () => {
    if (agendaItems.length === 0) return;
    const lines = agendaItems.map((apt) => {
      const time = apt.isAllDay ? 'All day' : format(new Date(apt.startUtc), 'HH:mm');
      return `- **${time}** — ${apt.title || 'Untitled event'}${apt.location ? ` (${apt.location})` : ''}`;
    });
    onInsertAgenda(`\n## Agenda (${format(activeDayDate, 'MMM d')})\n\n${lines.join('\n')}\n`);
  };

  if (previewRev && activeNote) {
    return (
      <aside
        style={{ width }}
        className="h-full border-l border-line bg-surface flex flex-col shrink-0 overflow-hidden text-xs"
      >
        <div className="px-3 py-2.5 border-b border-line flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setPreviewRev(null)}
            className="inline-flex items-center gap-1 text-fg-secondary hover:text-fg font-medium cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void navigator.clipboard.writeText(previewRev.content)}
              className="p-1 rounded hover:bg-hover text-fg-muted hover:text-fg cursor-pointer"
              title="Copy all"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                onRestoreRevision(activeNote.id, previewRev.id);
                setPreviewRev(null);
              }}
              className="px-2 py-1 rounded bg-accent hover:bg-accent-hover text-white font-semibold cursor-pointer inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restore</span>
            </button>
          </div>
        </div>
        <div className="px-3 py-2 border-b border-line text-[11px] text-fg-muted">
          {format(new Date(previewRev.createdAt), 'MMM d, yyyy · HH:mm')}
          {previewRev.reason ? ` · ${previewRev.reason}` : ''}
        </div>
        <pre className="flex-1 overflow-auto p-3 font-mono text-[11px] whitespace-pre-wrap text-fg-secondary select-text">
          {previewRev.content}
        </pre>
      </aside>
    );
  }

  return (
    <aside
      style={{ width }}
      className="h-full border-l border-line bg-surface flex flex-col shrink-0 overflow-y-auto text-xs"
    >
      {/* Day Notes Mini Calendar */}
      <div className="p-3 border-b border-line space-y-2.5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMonth(subMonths(month, 1))}
            className="p-1 rounded hover:bg-hover text-fg-muted hover:text-fg cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="font-semibold text-fg">{format(month, 'MMMM yyyy')}</span>
          <button
            type="button"
            onClick={() => setMonth(addMonths(month, 1))}
            className="p-1 rounded hover:bg-hover text-fg-muted hover:text-fg cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-medium text-fg-muted">
          {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
            <span key={d} className="py-0.5">{d}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-0.5 text-center">
          {calendarDays.map((day) => {
            const key = format(day, 'yyyy-MM-dd');
            const inMonth = isSameMonth(day, month);
            const hasNote = dayNoteKeys.has(key);
            const isSelected = activeNote?.dayKey === key;
            const isToday = isSameDay(day, new Date());

            return (
              <button
                key={key}
                type="button"
                onClick={() => onOpenDayNote(day)}
                title={hasNote ? `Open day note (${key})` : `Create day note (${key})`}
                className={cn(
                  'h-7 rounded-md text-[11px] flex flex-col items-center justify-center cursor-pointer transition-colors relative',
                  isSelected
                    ? 'bg-accent text-white font-bold'
                    : isToday
                    ? 'border border-accent text-accent-fg font-semibold'
                    : !inMonth
                    ? 'text-fg-muted/45 hover:bg-hover'
                    : hasNote
                    ? 'text-accent-fg font-semibold hover:bg-accent-soft'
                    : 'text-fg-secondary hover:bg-hover'
                )}
              >
                <span className="leading-none">{format(day, 'd')}</span>
                {hasNote && !isSelected && (
                  <span className="w-1 h-1 rounded-full bg-accent mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Day Agenda (read-only CalDev) */}
      {(activeNote?.dayKey || agendaItems.length > 0) && (
        <div className="p-3 border-b border-line space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-fg flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-accent-fg" />
              <span>Agenda</span>
            </span>
            {agendaItems.length > 0 ? (
              <button
                type="button"
                onClick={handleInsertAgenda}
                className="text-[11px] font-medium text-accent-fg hover:underline cursor-pointer"
              >
                Insert agenda
              </button>
            ) : (
              <Link href="/calendar" className="text-[11px] text-fg-muted hover:text-accent-fg">
                Calendar
              </Link>
            )}
          </div>

          {agendaItems.length === 0 ? (
            <p className="text-[11px] text-fg-muted">
              No events for {format(activeDayDate, 'MMM d')}.
            </p>
          ) : (
            <div className="space-y-1.5">
              {agendaItems.map((apt) => (
                <Link
                  key={apt.id}
                  href="/calendar"
                  className="block p-2 rounded-lg border border-line bg-canvas/70 hover:border-accent transition-colors"
                >
                  <div className="flex items-center gap-2 font-medium text-fg truncate">
                    <span className="w-2 h-2 rounded-full bg-accent shrink-0" />
                    <span className="truncate">{apt.title || 'Untitled event'}</span>
                  </div>
                  <div className="pl-4 text-[10px] text-fg-muted mt-0.5">
                    {apt.isAllDay ? 'All day' : `${format(new Date(apt.startUtc), 'HH:mm')} – ${format(new Date(apt.endUtc), 'HH:mm')}`}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Outline */}
      {activeNote && outline.length > 0 && (
        <div className="p-3 border-b border-line space-y-1.5">
          <div className="font-semibold text-fg flex items-center gap-1.5">
            <List className="w-3.5 h-3.5 text-fg-muted" />
            <span>Outline</span>
          </div>
          <div className="space-y-0.5">
            {outline.map((item, i) => (
              <button
                key={`${item.line}-${i}`}
                type="button"
                onClick={() => onJumpToLine(item.line)}
                style={{ paddingLeft: `${(item.level - 1) * 10 + 6}px` }}
                className="w-full text-left py-1 pr-2 rounded text-[11px] text-fg-secondary hover:bg-hover hover:text-fg truncate cursor-pointer"
              >
                {item.text}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Clone Places & Backlinks */}
      {activeNote && (
        <div className="p-3 border-b border-line space-y-2.5">
          {allPaths.length > 1 && (
            <div className="space-y-1">
              <div className="font-semibold text-fg text-[11px]">Places ({allPaths.length})</div>
              {allPaths.map((p, i) => (
                <div key={i} className="text-[11px] text-fg-muted truncate">
                  {p.map((c) => c.title).join(' › ')}
                </div>
              ))}
            </div>
          )}

          <div className="space-y-1">
            <div className="font-semibold text-fg text-[11px]">Backlinks ({backlinks.length})</div>
            {backlinks.length === 0 ? (
              <p className="text-[11px] text-fg-muted">No notes link here yet.</p>
            ) : (
              <div className="space-y-0.5">
                {backlinks.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onOpenNote(b.id)}
                    className="w-full flex items-center gap-1.5 px-1.5 py-1 rounded text-[11px] text-accent-fg hover:bg-hover cursor-pointer truncate"
                  >
                    <span className="shrink-0">{b.icon || <FileText className="w-3 h-3" />}</span>
                    <span className="truncate">{b.title}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Revisions History */}
      {activeNote && (
        <div className="p-3 space-y-1.5">
          <div className="font-semibold text-fg flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-fg-muted" />
            <span>Revisions ({activeNote.revisions.length})</span>
          </div>
          {activeNote.revisions.length === 0 ? (
            <p className="text-[11px] text-fg-muted">Snapshots appear automatically as you edit.</p>
          ) : (
            <div className="space-y-1">
              {activeNote.revisions.map((rev) => (
                <div
                  key={rev.id}
                  className="p-2 rounded-lg border border-line bg-canvas/60 flex items-center justify-between gap-1.5"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-fg truncate">
                      {format(new Date(rev.createdAt), 'MMM d · HH:mm')}
                    </div>
                    <div className="text-[10px] text-fg-muted truncate">
                      {rev.content.length} chars{rev.reason ? ` · ${rev.reason}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onTogglePinRevision(activeNote.id, rev.id)}
                      className={cn(
                        'p-1 rounded hover:bg-hover cursor-pointer',
                        rev.pinned ? 'text-accent-fg' : 'text-fg-muted'
                      )}
                      title={rev.pinned ? 'Unpin revision' : 'Pin revision'}
                    >
                      <Pin className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewRev(rev)}
                      className="p-1 rounded hover:bg-hover text-fg-muted hover:text-fg cursor-pointer"
                      title="View revision"
                    >
                      <Eye className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
