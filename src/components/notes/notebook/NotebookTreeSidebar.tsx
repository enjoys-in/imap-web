'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  Compass,
  ExternalLink,
  FileText,
  LayoutTemplate,
  Link2,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from '@/components/ui/icons';
import {
  downloadNoteAsMarkdown,
  getChildPlacements,
  getPlacementsForNote,
  searchNotebookNotes,
  type NotebookNote,
  type NotebookPlacement,
} from '@/lib/notebookUtils';
import { cn } from '@/lib/utils';

interface NotebookTreeSidebarProps {
  notes: Record<string, NotebookNote>;
  placements: NotebookPlacement[];
  expandedIds: string[];
  activeNoteId: string | null;
  width: number;
  onSelectNote: (noteId: string, opts?: { newTab?: boolean; background?: boolean }) => void;
  onCreateNote: (input?: { parentId?: string | null; templateId?: string }) => void;
  onOpenToday: () => void;
  onOpenJump: () => void;
  onToggleExpand: (placementId: string) => void;
  onMovePlacement: (placementId: string, targetParentId: string | null, beforeId?: string) => void;
  onCloneNote: (noteId: string, targetParentId: string | null) => void;
  onRemovePlacement: (placementId: string) => void;
  onRenameNote: (noteId: string, title: string) => void;
  onSetPrefix: (placementId: string, prefix: string) => void;
  onSetIcon: (noteId: string, icon: string) => void;
  onToggleTemplate: (noteId: string) => void;
  onTrashNote: (noteId: string) => void;
  onRestoreNote: (noteId: string) => void;
  onDeleteForever: (noteId: string) => void;
  onEmptyTrash: () => void;
  onToggleSidePanel: () => void;
}

export function NotebookTreeSidebar(props: NotebookTreeSidebarProps) {
  const {
    notes,
    placements,
    expandedIds,
    activeNoteId,
    width,
  } = props;

  const [query, setQuery] = useState('');
  const [tplOpen, setTplOpen] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [dragPlacementId, setDragPlacementId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ placement: NotebookPlacement; x: number; y: number } | null>(null);

  const expandedSet = useMemo(() => new Set(expandedIds), [expandedIds]);
  const templates = useMemo(
    () => Object.values(notes).filter((n) => !n.trashedAt && n.isTemplate),
    [notes]
  );
  const trashedNotes = useMemo(
    () => Object.values(notes).filter((n) => Boolean(n.trashedAt)),
    [notes]
  );
  const searchResults = useMemo(
    () => (query.trim() ? searchNotebookNotes(Object.values(notes), query) : []),
    [notes, query]
  );

  const renderNode = (placement: NotebookPlacement, depth: number): React.ReactNode => {
    const note = notes[placement.noteId];
    if (!note || note.trashedAt) return null;
    const children = getChildPlacements(placements, notes, note.id);
    const hasChildren = children.length > 0;
    const isExpanded = expandedSet.has(placement.id);
    const isActive = note.id === activeNoteId;
    const isCloned = getPlacementsForNote(placements, note.id).length > 1;
    const label = placement.prefix ? `${placement.prefix} ${note.title}` : note.title;

    return (
      <div key={placement.id}>
        <div
          draggable
          onDragStart={(e) => {
            e.stopPropagation();
            setDragPlacementId(placement.id);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDropTargetId(placement.id);
          }}
          onDragLeave={() => {
            if (dropTargetId === placement.id) setDropTargetId(null);
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDropTargetId(null);
            if (dragPlacementId && dragPlacementId !== placement.id) {
              props.onMovePlacement(dragPlacementId, note.id);
            }
            setDragPlacementId(null);
          }}
          onDragEnd={() => {
            setDragPlacementId(null);
            setDropTargetId(null);
          }}
          onClick={(e) =>
            props.onSelectNote(note.id, { newTab: e.ctrlKey || e.metaKey, background: e.ctrlKey || e.metaKey })
          }
          onAuxClick={(e) => {
            if (e.button === 1) {
              e.preventDefault();
              props.onSelectNote(note.id, { newTab: true, background: true });
            }
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            setMenu({ placement, x: e.clientX, y: e.clientY });
          }}
          style={{ paddingLeft: `${depth * 14 + 6}px` }}
          className={cn(
            'group flex items-center gap-1 pr-1.5 h-7 rounded-md text-xs cursor-pointer transition-colors select-none',
            isActive
              ? 'bg-accent-soft text-fg font-semibold'
              : 'text-fg-secondary hover:bg-hover hover:text-fg',
            dropTargetId === placement.id && 'ring-1 ring-accent bg-accent-soft/50'
          )}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              props.onToggleExpand(placement.id);
            }}
            className={cn(
              'w-4 h-4 flex items-center justify-center rounded hover:bg-black/10 dark:hover:bg-white/10 shrink-0',
              !hasChildren && 'invisible'
            )}
            aria-label={isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          </button>

          <span className="shrink-0 w-4 flex items-center justify-center text-xs leading-none">
            {note.icon || <FileText className="w-3.5 h-3.5 text-fg-muted" />}
          </span>

          <span className="flex-1 truncate">{label}</span>

          {isCloned && <Link2 className="w-3 h-3 text-fg-muted shrink-0" aria-label="In multiple places" />}
          {note.isTemplate && <LayoutTemplate className="w-3 h-3 text-accent-fg shrink-0" aria-label="Template" />}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
              setMenu({ placement, x: rect.left, y: rect.bottom + 4 });
            }}
            className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-fg-muted hover:text-fg shrink-0 cursor-pointer"
            aria-label="Note actions"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>

        {hasChildren && isExpanded && (
          <div>{children.map((child) => renderNode(child, depth + 1))}</div>
        )}
      </div>
    );
  };

  const rootPlacements = getChildPlacements(placements, notes, null);
  const menuNote = menu ? notes[menu.placement.noteId] : null;
  const menuIsCloned = menuNote ? getPlacementsForNote(placements, menuNote.id).length > 1 : false;

  return (
    <aside
      style={{ width }}
      className="h-full border-r border-line bg-surface flex flex-col shrink-0 overflow-hidden text-xs"
    >
      {/* Search + Action Bar */}
      <div className="p-2.5 space-y-2 border-b border-line shrink-0">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-fg-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes (tag:, title:)…"
            className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-line bg-canvas text-xs text-fg placeholder:text-fg-muted outline-none focus:border-accent"
          />
        </div>

        <div className="flex items-center gap-1.5 relative">
          <div className="flex flex-1 rounded-lg overflow-hidden border border-accent bg-accent text-white">
            <button
              type="button"
              onClick={() => props.onCreateNote({ parentId: null })}
              className="flex-1 h-7 px-2 flex items-center justify-center gap-1 text-[11px] font-semibold hover:bg-accent-hover cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New note</span>
            </button>
            <button
              type="button"
              onClick={() => setTplOpen((v) => !v)}
              className="w-6 h-7 flex items-center justify-center border-l border-white/25 hover:bg-accent-hover cursor-pointer"
              title="New note from template"
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={props.onOpenToday}
            className="h-7 px-2 rounded-lg border border-line bg-canvas hover:bg-hover text-fg font-medium text-[11px] flex items-center gap-1 cursor-pointer shrink-0"
            title="Open today's day note"
          >
            <Calendar className="w-3.5 h-3.5 text-accent-fg" />
            <span>Today</span>
          </button>

          <button
            type="button"
            onClick={props.onOpenJump}
            className="h-7 w-7 rounded-lg border border-line bg-canvas hover:bg-hover text-fg-secondary hover:text-fg flex items-center justify-center cursor-pointer shrink-0"
            title="Jump to note (Ctrl+J)"
          >
            <Compass className="w-3.5 h-3.5" />
          </button>

          {tplOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setTplOpen(false)} />
              <div className="absolute left-0 top-full mt-1 z-40 w-52 py-1 rounded-lg border border-line-strong bg-elevated shadow-xl">
                <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-fg-muted">
                  From template
                </div>
                {templates.length === 0 ? (
                  <div className="px-3 py-2 text-[11px] text-fg-muted">
                    No templates yet. Mark any note &ldquo;Use as template&rdquo;.
                  </div>
                ) : (
                  templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        props.onCreateNote({ templateId: tpl.id });
                        setTplOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 hover:bg-hover flex items-center gap-2 text-fg cursor-pointer"
                    >
                      <span>{tpl.icon || '📝'}</span>
                      <span className="truncate">{tpl.title}</span>
                    </button>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Tree or Search Results or Trash */}
      <div
        className="flex-1 overflow-y-auto p-1.5 space-y-0.5"
        onDragOver={(e) => e.preventDefault()}
        onDrop={() => {
          if (dragPlacementId) props.onMovePlacement(dragPlacementId, null);
          setDragPlacementId(null);
          setDropTargetId(null);
        }}
      >
        {query.trim() ? (
          searchResults.length === 0 ? (
            <div className="py-8 text-center text-fg-muted text-[11px]">No matching notes</div>
          ) : (
            searchResults.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={(e) => props.onSelectNote(note.id, { newTab: e.ctrlKey || e.metaKey })}
                className={cn(
                  'w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-left cursor-pointer',
                  note.id === activeNoteId ? 'bg-accent-soft text-fg font-semibold' : 'hover:bg-hover text-fg-secondary'
                )}
              >
                <span className="shrink-0">{note.icon || <FileText className="w-3.5 h-3.5 text-fg-muted" />}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-fg">{note.title}</div>
                  {note.tags.length > 0 && (
                    <div className="text-[10px] text-fg-muted truncate">#{note.tags.join(' #')}</div>
                  )}
                </div>
              </button>
            ))
          )
        ) : (
          <>
            {rootPlacements.map((p) => renderNode(p, 0))}

            {/* Trash Toggle */}
            <div className="pt-2 mt-2 border-t border-line/70">
              <button
                type="button"
                onClick={() => setShowTrash((v) => !v)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-fg-muted hover:text-fg hover:bg-hover cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Trash</span>
                </span>
                <span className="text-[10px] font-mono">{trashedNotes.length}</span>
              </button>

              {showTrash && (
                <div className="pl-2 pr-1 pt-1 space-y-1">
                  {trashedNotes.length === 0 ? (
                    <div className="px-2 py-1.5 text-[11px] text-fg-muted">Trash is empty</div>
                  ) : (
                    <>
                      {trashedNotes.map((tn) => (
                        <div
                          key={tn.id}
                          className="flex items-center justify-between gap-1 px-2 py-1 rounded bg-canvas/70 border border-line"
                        >
                          <span className="truncate text-[11px] text-fg-secondary">{tn.title}</span>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => props.onRestoreNote(tn.id)}
                              className="p-1 rounded hover:bg-hover text-accent-fg cursor-pointer"
                              title="Restore"
                            >
                              <RotateCcw className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => props.onDeleteForever(tn.id)}
                              className="p-1 rounded hover:bg-hover text-red-500 cursor-pointer"
                              title="Delete permanently"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={props.onEmptyTrash}
                        className="w-full text-center text-[10px] font-semibold text-red-500 hover:underline py-1 cursor-pointer"
                      >
                        Empty trash
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Footer: Day notes + separate Sticky Notes link */}
      <div className="p-2 border-t border-line flex items-center justify-between gap-1 shrink-0">
        <button
          type="button"
          onClick={props.onToggleSidePanel}
          className="flex items-center gap-1.5 px-2 py-1.5 rounded-md text-fg-secondary hover:text-fg hover:bg-hover cursor-pointer font-medium"
        >
          <Calendar className="w-3.5 h-3.5 text-accent-fg" />
          <span>Day notes</span>
        </button>
        <Link
          href="/notes/sticky"
          className="flex items-center gap-1 px-2 py-1.5 rounded-md text-fg-muted hover:text-fg hover:bg-hover font-medium"
          title="Open separate Sticky Notes scratchpads"
        >
          <span>Sticky notes</span>
          <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      {/* Tree Context Menu */}
      {menu && menuNote && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenu(null)} />
          <div
            role="menu"
            style={{ left: Math.min(menu.x, window.innerWidth - 210), top: Math.min(menu.y, window.innerHeight - 320) }}
            className="fixed z-50 w-48 py-1 rounded-lg border border-line-strong bg-elevated shadow-xl text-xs text-fg"
          >
            <button type="button" onClick={() => { props.onSelectNote(menuNote.id, { newTab: true }); setMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer">
              Open in new tab
            </button>
            <button type="button" onClick={() => { props.onCreateNote({ parentId: menuNote.id }); setMenu(null); }} className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer">
              New note inside
            </button>
            <button
              type="button"
              onClick={() => {
                const next = window.prompt('Rename note', menuNote.title);
                if (next !== null && next.trim()) props.onRenameNote(menuNote.id, next.trim());
                setMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
            >
              Rename
            </button>
            <button
              type="button"
              onClick={() => {
                const next = window.prompt('Prefix for this location (blank to clear)', menu.placement.prefix || '');
                if (next !== null) props.onSetPrefix(menu.placement.id, next);
                setMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
            >
              Prefix…
            </button>
            <button
              type="button"
              onClick={() => {
                const next = window.prompt('Emoji icon (blank to remove)', menuNote.icon || '');
                if (next !== null) props.onSetIcon(menuNote.id, next.trim());
                setMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
            >
              Set icon…
            </button>
            <button
              type="button"
              onClick={() => {
                props.onCloneNote(menuNote.id, null);
                setMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
            >
              Clone to root
            </button>
            <button
              type="button"
              onClick={() => {
                props.onToggleTemplate(menuNote.id);
                setMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
            >
              {menuNote.isTemplate ? 'Unmark as template' : 'Use as template'}
            </button>
            <button
              type="button"
              onClick={() => {
                downloadNoteAsMarkdown(menuNote);
                setMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
            >
              Export as Markdown
            </button>
            <div className="my-1 border-t border-line" />
            {menuIsCloned && (
              <button
                type="button"
                onClick={() => {
                  props.onRemovePlacement(menu.placement.id);
                  setMenu(null);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
              >
                Remove from here
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                props.onTrashNote(menuNote.id);
                setMenu(null);
              }}
              className="w-full text-left px-3 py-1.5 text-red-500 hover:bg-hover cursor-pointer"
            >
              Delete
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
