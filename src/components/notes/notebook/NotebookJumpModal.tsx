'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Search } from '@/components/ui/icons';
import {
  getAllBreadcrumbs,
  jumpScore,
  type NotebookNote,
  type NotebookPlacement,
} from '@/lib/notebookUtils';
import { cn } from '@/lib/utils';

interface NotebookJumpModalProps {
  open: boolean;
  notes: Record<string, NotebookNote>;
  placements: NotebookPlacement[];
  onClose: () => void;
  onOpenNote: (noteId: string, opts?: { newTab?: boolean; background?: boolean }) => void;
}

export function NotebookJumpModal({
  open,
  notes,
  placements,
  onClose,
  onOpenNote,
}: NotebookJumpModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 10);
    return () => window.clearTimeout(t);
  }, [open]);

  const results = useMemo(() => {
    const active = Object.values(notes).filter((n) => !n.trashedAt);
    const ranked = active
      .map((note) => ({ note, score: jumpScore(note.title, query) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return b.note.updatedAt.localeCompare(a.note.updatedAt);
      })
      .slice(0, 12);

    return ranked.map(({ note }) => {
      const paths = getAllBreadcrumbs(placements, notes, note.id);
      const firstPath = paths[0] ?? [];
      const parentTrail = firstPath
        .slice(0, -1)
        .map((c) => (c.prefix ? `${c.prefix} ${c.title}` : c.title))
        .join(' › ');
      return { note, parentTrail };
    });
  }, [notes, placements, query]);

  const clampedIdx = results.length === 0 ? 0 : Math.min(activeIndex, results.length - 1);

  if (!open) return null;

  const choose = (noteId: string, newTab = false, background = false) => {
    onOpenNote(noteId, { newTab, background });
    setQuery('');
    setActiveIndex(0);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && results[clampedIdx]) {
      e.preventDefault();
      choose(results[clampedIdx].note.id, e.ctrlKey || e.metaKey);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-100"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Jump to note"
        className="w-full max-w-[500px] rounded-xl border border-line-strong bg-elevated shadow-2xl overflow-hidden text-fg"
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 px-3.5 h-11 border-b border-line bg-canvas/70">
          <Search className="w-4 h-4 text-fg-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to a note…"
            className="flex-1 bg-transparent text-sm text-fg placeholder:text-fg-muted outline-none"
          />
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-line text-fg-muted bg-surface">
            Esc
          </kbd>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-1.5">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-fg-muted">
              No matching notes found
            </div>
          ) : (
            results.map(({ note, parentTrail }, idx) => (
              <button
                key={note.id}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={(e) => choose(note.id, e.ctrlKey || e.metaKey, e.ctrlKey || e.metaKey)}
                onAuxClick={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    choose(note.id, true, true);
                  }
                }}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer',
                  idx === clampedIdx ? 'bg-accent-soft text-fg' : 'hover:bg-hover text-fg-secondary'
                )}
              >
                <span className="w-5 h-5 flex items-center justify-center text-sm shrink-0">
                  {note.icon || <FileText className="w-4 h-4 text-fg-muted" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-fg truncate">{note.title}</div>
                  {parentTrail && (
                    <div className="text-[11px] text-fg-muted truncate">{parentTrail}</div>
                  )}
                </div>
              </button>
            ))
          )}
        </div>

        <div className="px-3.5 py-2 border-t border-line bg-surface/60 text-[11px] text-fg-muted flex items-center gap-3">
          <span>↑↓ to choose</span>
          <span>Enter to open</span>
          <span>Ctrl/⌘+Enter in a new tab</span>
        </div>
      </div>
    </div>
  );
}
