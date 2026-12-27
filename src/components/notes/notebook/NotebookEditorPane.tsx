'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import {
  Bold,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Download,
  FileCode,
  FileText,
  Grid,
  Highlighter,
  Info,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  MoreHorizontal,
  PanelLeft,
  Plus,
  Printer,
  Quote,
  Search,
  Strikethrough,
  Tag,
  Trash2,
  Underline,
  Undo2,
  X,
} from '@/components/ui/icons';
import {
  downloadNoteAsMarkdown,
  getAllBreadcrumbs,
  getBacklinks,
  getChildPlacements,
  type NotebookNote,
  type NotebookPlacement,
} from '@/lib/notebookUtils';
import { NotebookMarkdownPreview } from './NotebookMarkdownPreview';
import { cn } from '@/lib/utils';

interface NotebookEditorPaneProps {
  note: NotebookNote | null;
  notes: Record<string, NotebookNote>;
  placements: NotebookPlacement[];
  sidePanelOpen: boolean;
  jumpToLineRequest: { line: number; seq: number } | null;
  onUpdateNote: (id: string, patch: Partial<NotebookNote>) => void;
  onAddTag: (id: string, tag: string) => void;
  onRemoveTag: (id: string, tag: string) => void;
  onToggleTemplate: (id: string) => void;
  onSetDayTemplate: (id: string) => void;
  onTrashNote: (id: string) => void;
  onOpenNote: (id: string, opts?: { newTab?: boolean; background?: boolean }) => void;
  onToggleSidePanel: () => void;
  onCreateChildNote: (parentId: string) => void;
}

const SLASH_ITEMS = [
  { id: 'h1', label: 'Heading 1', insert: '# ' },
  { id: 'h2', label: 'Heading 2', insert: '## ' },
  { id: 'h3', label: 'Heading 3', insert: '### ' },
  { id: 'ul', label: 'Bullet list', insert: '- ' },
  { id: 'ol', label: 'Numbered list', insert: '1. ' },
  { id: 'todo', label: 'Checklist', insert: '- [ ] ' },
  { id: 'quote', label: 'Quote', insert: '> ' },
  { id: 'code', label: 'Code block', insert: '```\n\n```' },
  { id: 'mermaid', label: 'Mermaid diagram', insert: '```mermaid\nflowchart LR\n  A[Start] --> B[Done]\n```' },
  { id: 'table', label: 'Table', insert: '| Column 1 | Column 2 |\n| --- | --- |\n| Cell | Cell |' },
  { id: 'hr', label: 'Divider', insert: '\n---\n' },
];

export function NotebookEditorPane({
  note,
  notes,
  placements,
  sidePanelOpen,
  jumpToLineRequest,
  onUpdateNote,
  onAddTag,
  onRemoveTag,
  onToggleTemplate,
  onSetDayTemplate,
  onTrashNote,
  onOpenNote,
  onToggleSidePanel,
  onCreateChildNote,
}: NotebookEditorPaneProps) {
  const [mode, setMode] = useState<'edit' | 'preview' | 'split'>('edit');
  const [tagMenuOpen, setTagMenuOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const [pathsOpen, setPathsOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [slashQuery, setSlashQuery] = useState<string | null>(null);
  const [slashIdx, setSlashIdx] = useState(0);
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!jumpToLineRequest || !note) return;
    const el = textareaRef.current;
    if (!el) return;
    const lines = note.content.split(/\r?\n/);
    const lineIdx = Math.max(0, Math.min(jumpToLineRequest.line, lines.length - 1));
    const offset = lines.slice(0, lineIdx).reduce((sum, l) => sum + l.length + 1, 0);
    el.focus();
    el.setSelectionRange(offset, offset);
    el.scrollTop = Math.max(0, lineIdx * 22 - 40);
  }, [jumpToLineRequest, note]);

  const allNotes = useMemo(() => Object.values(notes).filter((n) => !n.trashedAt), [notes]);
  const allTags = useMemo(() => {
    const s = new Set<string>();
    for (const n of allNotes) n.tags.forEach((t) => s.add(t));
    return Array.from(s).sort();
  }, [allNotes]);

  const breadcrumbs = useMemo(
    () => (note ? getAllBreadcrumbs(placements, notes, note.id) : []),
    [placements, notes, note]
  );
  const backlinks = useMemo(() => (note ? getBacklinks(allNotes, note) : []), [allNotes, note]);
  const children = useMemo(
    () => (note ? getChildPlacements(placements, notes, note.id) : []),
    [placements, notes, note]
  );

  if (!note) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-canvas text-fg-muted p-6 text-center space-y-2">
        <FileText className="w-10 h-10 opacity-30" />
        <p className="text-sm font-medium text-fg-secondary">Select a note to start writing</p>
        <p className="text-xs">Press Ctrl+J to jump to any note, or create a new one from the sidebar.</p>
      </div>
    );
  }

  const pushUndo = () => setUndoStack((prev) => [note.content, ...prev].slice(0, 20));

  const applyWrap = (before: string, after = before, placeholder = 'text') => {
    const el = textareaRef.current;
    pushUndo();
    if (!el) {
      onUpdateNote(note.id, { content: `${note.content}${before}${placeholder}${after}` });
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = note.content.slice(start, end) || placeholder;
    const next = note.content.slice(0, start) + before + selected + after + note.content.slice(end);
    onUpdateNote(note.id, { content: next });
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  const insertSnippet = (snippet: string, replaceSlash = false) => {
    const el = textareaRef.current;
    pushUndo();
    if (!el) {
      onUpdateNote(note.id, { content: `${note.content}\n${snippet}` });
      return;
    }
    const pos = el.selectionStart;
    let start = pos;
    if (replaceSlash) {
      const before = note.content.slice(0, pos);
      const slashPos = before.lastIndexOf('/');
      if (slashPos >= 0) start = slashPos;
    }
    const next = note.content.slice(0, start) + snippet + note.content.slice(pos);
    onUpdateNote(note.id, { content: next });
    setSlashQuery(null);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + snippet.length, start + snippet.length);
    });
  };

  const handleToggleCheckbox = (lineIdx: number) => {
    const lines = note.content.split(/\r?\n/);
    if (!lines[lineIdx]) return;
    lines[lineIdx] = lines[lineIdx].replace(/\[([ xX])\]/, (_, mark) =>
      mark.toLowerCase() === 'x' ? '[ ]' : '[x]'
    );
    pushUndo();
    onUpdateNote(note.id, { content: lines.join('\n') });
  };

  const filteredSlash = slashQuery !== null
    ? SLASH_ITEMS.filter((s) => s.label.toLowerCase().includes(slashQuery.toLowerCase()))
    : [];

  const handleEditorChange = (value: string, cursor: number) => {
    pushUndo();
    onUpdateNote(note.id, { content: value });
    const before = value.slice(0, cursor);
    const match = before.match(/(?:^|\s)\/([a-zA-Z0-9]*)$/);
    if (match) {
      setSlashQuery(match[1]);
      setSlashIdx(0);
    } else {
      setSlashQuery(null);
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      setFindOpen(true);
      return;
    }
    if (slashQuery !== null && filteredSlash.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashIdx((i) => (i + 1) % filteredSlash.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashIdx((i) => (i - 1 + filteredSlash.length) % filteredSlash.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        insertSnippet(filteredSlash[slashIdx].insert, true);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setSlashQuery(null);
      }
    }
  };

  const findCount = findQuery.trim()
    ? note.content.toLowerCase().split(findQuery.toLowerCase()).length - 1
    : 0;
  const primaryPath = breadcrumbs[0] ?? [];

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-canvas">
      {/* Header / Tag & Mode Strip */}
      <div className="px-3 md:px-4 h-10 border-b border-line flex items-center justify-between gap-2 shrink-0 bg-canvas">
        <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto">
          {note.tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface border border-line text-[11px] text-fg-secondary shrink-0"
            >
              <Tag className="w-2.5 h-2.5 text-accent-fg" />
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => onRemoveTag(note.id, tag)}
                className="hover:text-fg cursor-pointer"
                aria-label={`Remove ${tag}`}
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          ))}

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setTagMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-dashed border-line-strong text-[11px] text-fg-muted hover:text-fg hover:border-accent cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Tag</span>
            </button>
            {tagMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setTagMenuOpen(false)} />
                <div className="absolute left-0 top-full mt-1 z-40 w-48 p-1.5 rounded-lg border border-line-strong bg-elevated shadow-xl space-y-1">
                  <input
                    type="text"
                    autoFocus
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && tagDraft.trim()) {
                        onAddTag(note.id, tagDraft);
                        setTagDraft('');
                        setTagMenuOpen(false);
                      }
                    }}
                    placeholder="Find or create tag…"
                    className="w-full h-7 px-2 rounded border border-line bg-canvas text-xs outline-none focus:border-accent"
                  />
                  {allTags
                    .filter((t) => !note.tags.includes(t) && t.toLowerCase().includes(tagDraft.toLowerCase()))
                    .slice(0, 6)
                    .map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          onAddTag(note.id, t);
                          setTagMenuOpen(false);
                        }}
                        className="w-full text-left px-2 py-1 rounded text-xs hover:bg-hover cursor-pointer"
                      >
                        {t}
                      </button>
                    ))}
                  {tagDraft.trim() && !allTags.includes(tagDraft.trim()) && (
                    <button
                      type="button"
                      onClick={() => {
                        onAddTag(note.id, tagDraft);
                        setTagDraft('');
                        setTagMenuOpen(false);
                      }}
                      className="w-full text-left px-2 py-1 rounded text-xs text-accent-fg hover:bg-hover cursor-pointer"
                    >
                      Create &ldquo;{tagDraft.trim()}&rdquo;
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-xs">
          <span className="hidden sm:inline text-[11px] text-fg-muted">Saved</span>

          <div className="flex items-center rounded-md border border-line bg-surface p-0.5 text-[11px]">
            {(['edit', 'split', 'preview'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={cn(
                  'px-2 py-0.5 rounded capitalize cursor-pointer transition-colors',
                  mode === m ? 'bg-canvas text-fg font-semibold shadow-2xs' : 'text-fg-muted hover:text-fg'
                )}
              >
                {m === 'edit' ? 'Write' : m === 'preview' ? 'Read' : 'Split'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleSidePanel}
            className={cn(
              'p-1.5 rounded-md cursor-pointer transition-colors',
              sidePanelOpen ? 'bg-accent-soft text-accent-fg' : 'text-fg-muted hover:text-fg hover:bg-hover'
            )}
            title="Toggle side panel"
          >
            <PanelLeft className="w-4 h-4 rotate-180" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              className="p-1.5 rounded-md text-fg-muted hover:text-fg hover:bg-hover cursor-pointer"
              title="Note options"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {moreOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMoreOpen(false)} />
                <div className="absolute right-0 top-full mt-1 z-40 w-48 py-1 rounded-lg border border-line-strong bg-elevated shadow-xl text-xs text-fg">
                  <button type="button" onClick={() => { setFindOpen(true); setMoreOpen(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-hover cursor-pointer">
                    <Search className="w-3.5 h-3.5" /> Find in note
                  </button>
                  <button type="button" onClick={() => { downloadNoteAsMarkdown(note); setMoreOpen(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-hover cursor-pointer">
                    <Download className="w-3.5 h-3.5" /> Export Markdown
                  </button>
                  <button type="button" onClick={() => { window.print(); setMoreOpen(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-hover cursor-pointer">
                    <Printer className="w-3.5 h-3.5" /> Print / Save PDF
                  </button>
                  <button type="button" onClick={() => { onToggleTemplate(note.id); setMoreOpen(false); }} className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer">
                    {note.isTemplate ? 'Unmark as template' : 'Use as template'}
                  </button>
                  {note.isTemplate && (
                    <button type="button" onClick={() => { onSetDayTemplate(note.id); setMoreOpen(false); }} className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer">
                      {note.isDayTemplate ? 'Remove day template' : 'Template for day notes'}
                    </button>
                  )}
                  {note.dayKey && (
                    <Link href="/calendar" onClick={() => setMoreOpen(false)} className="block px-3 py-1.5 hover:bg-hover">
                      Open in Calendar
                    </Link>
                  )}
                  <div className="my-1 border-t border-line" />
                  <button type="button" onClick={() => { onTrashNote(note.id); setMoreOpen(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 text-red-500 hover:bg-hover cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" /> Delete note
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Formatting Toolbar */}
      {mode !== 'preview' && (
        <div className="px-3 md:px-4 py-1.5 border-b border-line bg-surface/50 flex items-center gap-1 overflow-x-auto shrink-0 text-fg-secondary">
          <button type="button" onClick={() => applyWrap('**', '**', 'bold')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Bold"><Bold className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => applyWrap('*', '*', 'italic')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Italic"><Italic className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => applyWrap('<u>', '</u>', 'underline')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Underline"><Underline className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => applyWrap('~~', '~~', 'strike')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Strikethrough"><Strikethrough className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => applyWrap('==', '==', 'highlight')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Highlight"><Highlighter className="w-3.5 h-3.5" /></button>
          <span className="h-4 w-px bg-line mx-1 shrink-0" />
          <button type="button" onClick={() => insertSnippet('\n- ')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Bullet list"><List className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => insertSnippet('\n1. ')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Numbered list"><ListOrdered className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => insertSnippet('\n- [ ] ')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Checklist"><CheckSquare className="w-3.5 h-3.5" /></button>
          <span className="h-4 w-px bg-line mx-1 shrink-0" />
          <button type="button" onClick={() => insertSnippet('\n> ')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Quote"><Quote className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => applyWrap('`', '`', 'code')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Inline code"><FileCode className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => insertSnippet('\n| Column 1 | Column 2 |\n| --- | --- |\n| Cell | Cell |\n')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Insert table"><Grid className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => insertSnippet('\n---\n')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Divider"><Minus className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => applyWrap('[[', ']]', 'Note title')} className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer" title="Link to another note"><LinkIcon className="w-3.5 h-3.5" /></button>
          <span className="h-4 w-px bg-line mx-1 shrink-0" />
          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={() => {
              if (undoStack.length === 0) return;
              const [prev, ...rest] = undoStack;
              setUndoStack(rest);
              onUpdateNote(note.id, { content: prev });
            }}
            className="p-1.5 rounded hover:bg-hover hover:text-fg cursor-pointer disabled:opacity-40"
            title="Undo"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <span className="ml-auto text-[10px] text-fg-muted hidden lg:inline">
            Type <kbd className="px-1 py-0.5 rounded bg-canvas border border-line font-mono">/</kbd> for commands
          </span>
        </div>
      )}

      {/* Find in Note Bar */}
      {findOpen && (
        <div className="px-4 py-1.5 border-b border-line bg-surface flex items-center gap-2 text-xs shrink-0">
          <Search className="w-3.5 h-3.5 text-fg-muted" />
          <input
            type="text"
            autoFocus
            value={findQuery}
            onChange={(e) => setFindQuery(e.target.value)}
            placeholder="Find in note…"
            className="flex-1 bg-transparent outline-none text-fg"
          />
          {findQuery && <span className="text-[11px] text-fg-muted font-mono">{findCount} match{findCount === 1 ? '' : 'es'}</span>}
          <button type="button" onClick={() => { setFindOpen(false); setFindQuery(''); }} className="p-0.5 text-fg-muted hover:text-fg cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Editor Body */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {(mode === 'edit' || mode === 'split') && (
          <div className={cn('flex-1 flex flex-col min-w-0 overflow-y-auto px-5 sm:px-8 py-5 relative', mode === 'split' && 'border-r border-line')}>
            <div className="flex items-center gap-2.5 mb-3">
              <button
                type="button"
                onClick={() => {
                  const next = window.prompt('Emoji icon (leave blank to clear)', note.icon || '');
                  if (next !== null) onUpdateNote(note.id, { icon: next.trim() || undefined });
                }}
                className="text-2xl leading-none hover:scale-110 transition-transform cursor-pointer shrink-0"
                title="Change icon"
              >
                {note.icon || '📄'}
              </button>
              <input
                type="text"
                value={note.title}
                onChange={(e) => onUpdateNote(note.id, { title: e.target.value })}
                placeholder="Note title"
                className="flex-1 bg-transparent text-2xl font-bold tracking-tight text-fg outline-none min-w-0"
              />
            </div>

            <textarea
              ref={textareaRef}
              value={note.content}
              onChange={(e) => handleEditorChange(e.target.value, e.target.selectionStart)}
              onKeyDown={handleEditorKeyDown}
              placeholder="Write in Markdown… Type / for blocks, [[ to link another note."
              className="flex-1 w-full min-h-[260px] bg-transparent text-sm leading-relaxed text-fg outline-none resize-none font-mono sm:font-sans select-text"
            />

            {slashQuery !== null && filteredSlash.length > 0 && (
              <div className="absolute left-8 top-28 z-30 w-56 py-1 rounded-lg border border-line-strong bg-elevated shadow-xl text-xs">
                {filteredSlash.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      insertSnippet(item.insert, true);
                    }}
                    className={cn(
                      'w-full text-left px-3 py-1.5 cursor-pointer',
                      idx === slashIdx ? 'bg-accent-soft text-fg font-medium' : 'text-fg-secondary hover:bg-hover'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}

            {/* Empty parent note lists its sub-notes */}
            {!note.content.trim() && children.length > 0 && (
              <div className="mt-4 pt-4 border-t border-line space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
                  Sub-notes ({children.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {children.map((cp) => {
                    const cnItem = notes[cp.noteId];
                    if (!cnItem) return null;
                    return (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => onOpenNote(cnItem.id)}
                        className="p-2.5 rounded-lg border border-line bg-surface hover:border-accent flex items-center gap-2 text-left cursor-pointer"
                      >
                        <span>{cnItem.icon || '📄'}</span>
                        <span className="truncate text-xs font-medium text-fg">{cnItem.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {(mode === 'preview' || mode === 'split') && (
          <div className="flex-1 min-w-0 overflow-y-auto px-5 sm:px-8 py-5">
            {mode === 'preview' && (
              <div className="flex items-center gap-2.5 mb-4">
                <span className="text-2xl leading-none">{note.icon || '📄'}</span>
                <h1 className="text-2xl font-bold tracking-tight text-fg">{note.title}</h1>
              </div>
            )}
            <NotebookMarkdownPreview
              markdown={note.content || ''}
              notes={allNotes}
              onOpenNote={onOpenNote}
              onToggleCheckbox={handleToggleCheckbox}
            />
            {!note.content.trim() && children.length > 0 && (
              <div className="mt-4 space-y-1.5">
                {children.map((cp) => {
                  const child = notes[cp.noteId];
                  if (!child) return null;
                  return (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => onOpenNote(child.id)}
                      className="block text-sm text-accent-fg hover:underline cursor-pointer"
                    >
                      {child.icon || '📄'} {child.title}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Path / Status Bar */}
      <footer className="px-3 md:px-4 h-8 border-t border-line bg-surface flex items-center justify-between gap-2 text-[11px] text-fg-muted shrink-0 select-none">
        <div className="flex items-center gap-1 min-w-0 overflow-hidden">
          {primaryPath.map((crumb, idx) => (
            <React.Fragment key={crumb.placementId}>
              {idx > 0 && <ChevronRight className="w-3 h-3 shrink-0 opacity-60" />}
              <button
                type="button"
                onClick={() => onOpenNote(crumb.noteId)}
                className={cn(
                  'truncate hover:text-fg cursor-pointer flex items-center gap-1',
                  idx === primaryPath.length - 1 && 'text-fg font-medium'
                )}
              >
                {crumb.icon && <span>{crumb.icon}</span>}
                <span className="truncate">{crumb.prefix ? `${crumb.prefix} ${crumb.title}` : crumb.title}</span>
              </button>
            </React.Fragment>
          ))}

          {breadcrumbs.length > 1 && (
            <div className="relative ml-1 shrink-0">
              <button
                type="button"
                onClick={() => setPathsOpen((v) => !v)}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-elevated border border-line hover:text-fg cursor-pointer"
              >
                <span>{breadcrumbs.length} paths</span>
                <ChevronDown className="w-3 h-3" />
              </button>
              {pathsOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setPathsOpen(false)} />
                  <div className="absolute left-0 bottom-full mb-1 z-40 w-64 py-1 rounded-lg border border-line-strong bg-elevated shadow-xl">
                    {breadcrumbs.map((path, pi) => (
                      <div key={pi} className="px-3 py-1.5 text-[11px] text-fg-secondary truncate">
                        {path.map((c) => c.title).join(' › ')}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden md:inline">
            Created {format(new Date(note.createdAt), 'MMM d')} · Updated {format(new Date(note.updatedAt), 'MMM d, HH:mm')}
          </span>
          <span className="hidden sm:inline">
            {note.tags.length} tag{note.tags.length === 1 ? '' : 's'} · {backlinks.length} backlink{backlinks.length === 1 ? '' : 's'}
          </span>
          <button
            type="button"
            onClick={() => onCreateChildNote(note.id)}
            className="hidden sm:inline-flex items-center gap-1 hover:text-fg cursor-pointer"
            title="New note inside this note"
          >
            <Plus className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onToggleSidePanel}
            className="hover:text-fg cursor-pointer"
            title="Toggle details panel"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
        </div>
      </footer>
    </div>
  );
}
