'use client';

import { create } from 'zustand';
import { format } from 'date-fns';
import {
  getChildPlacements,
  isDescendantOf,
  type NotebookNote,
  type NotebookPlacement,
  type NotebookTab,
} from '@/lib/notebookUtils';

const STORAGE_KEY = 'airsend_notebook_v1';

interface PersistedNotebookState {
  notes: Record<string, NotebookNote>;
  placements: NotebookPlacement[];
  tabs: NotebookTab[];
  activeTabId: string | null;
  expandedIds: string[]; // placementIds
  treeWidth: number;
  sidePanelWidth: number;
  sidePanelOpen: boolean;
}

interface NotebookStore extends PersistedNotebookState {
  lastClosedNoteIds: string[];
  createNote: (input?: {
    parentId?: string | null;
    title?: string;
    content?: string;
    icon?: string;
    tags?: string[];
    templateId?: string;
    dayKey?: string;
    isCodeNote?: boolean;
    codeLanguage?: string;
    openInTab?: boolean;
  }) => NotebookNote;
  updateNote: (id: string, patch: Partial<NotebookNote>, opts?: { reason?: string; forceRevision?: boolean }) => void;
  addTag: (noteId: string, tag: string) => void;
  removeTag: (noteId: string, tag: string) => void;
  toggleTemplate: (noteId: string) => void;
  setDayTemplate: (noteId: string) => void;
  toggleExpanded: (placementId: string) => void;
  setExpanded: (placementId: string, expanded: boolean) => void;
  movePlacement: (placementId: string, targetParentId: string | null, beforePlacementId?: string) => void;
  cloneNote: (noteId: string, targetParentId: string | null) => NotebookPlacement | null;
  setPlacementPrefix: (placementId: string, prefix: string) => void;
  removePlacement: (placementId: string) => { trashed: boolean; noteId: string };
  trashNote: (noteId: string) => string[];
  restoreNote: (noteId: string) => void;
  deleteForever: (noteId: string) => void;
  emptyTrash: () => void;
  restoreRevision: (noteId: string, revId: string) => void;
  togglePinRevision: (noteId: string, revId: string) => void;
  openOrCreateDayNote: (date: Date, opts?: { newTab?: boolean }) => NotebookNote;
  openNoteInTab: (noteId: string, opts?: { newTab?: boolean; background?: boolean }) => void;
  openEmptyTab: () => void;
  closeTab: (tabId: string) => void;
  closeOtherTabs: (tabId: string) => void;
  closeTabsRight: (tabId: string) => void;
  closeAllTabs: () => void;
  reopenClosedTab: () => void;
  togglePinTab: (tabId: string) => void;
  reorderTabs: (fromId: string, toId: string) => void;
  cycleTab: (dir: 1 | -1) => void;
  setActiveTab: (tabId: string) => void;
  setTreeWidth: (width: number) => void;
  setSidePanelWidth: (width: number) => void;
  setSidePanelOpen: (open: boolean) => void;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function buildSeedState(): PersistedNotebookState {
  const now = new Date();
  const iso = now.toISOString();
  const year = format(now, 'yyyy');
  const monthLabel = `${format(now, 'MM')} - ${format(now, 'MMMM')}`;
  const dayKey = format(now, 'yyyy-MM-dd');
  const dayLabel = `${format(now, 'dd')} - ${format(now, 'EEEE')}`;

  const notes: Record<string, NotebookNote> = {
    'nb-projects': {
      id: 'nb-projects',
      title: 'Projects',
      icon: '📁',
      tags: [],
      content: '',
      createdAt: iso,
      updatedAt: iso,
      revisions: [],
    },
    'nb-launch': {
      id: 'nb-launch',
      title: 'Launch plan',
      icon: '🚀',
      tags: ['project'],
      content: `## Overview\n\nAirSend Notebook keeps long-form notes, daily journals, and email takeaways organized in a tree — separate from quick Sticky Notes.\n\nLink notes anytime with [[Design notes]] or use \`/\` to insert headings, checklists, tables, code blocks, and note links.\n\n## Milestones\n\n- [x] Organize notes into folders & sub-notes\n- [x] Add tabs & quick jump (\`Ctrl+J\`)\n- [ ] Write weekly review inside [[${dayLabel}]]\n\n## Diagram\n\n\`\`\`mermaid\nflowchart LR\n  Capture[Quick idea] --> Organize[Tree & tags]\n  Organize --> Link[Backlinks & Daily Notes]\n\`\`\`\n`,
      createdAt: iso,
      updatedAt: iso,
      revisions: [],
    },
    'nb-design': {
      id: 'nb-design',
      title: 'Design notes',
      icon: '🎨',
      tags: ['design'],
      content: `## Principles\n\n- Keep writing calm and distraction-free.\n- Respect the active AirSend theme & surface finish.\n- Store revisions automatically before large edits.\n\n| Area | Status |\n| --- | --- |\n| Tree & Clones | Ready |\n| Quick Jump (Ctrl+J) | Ready |\n| Day Notes Agenda | Live read-only |\n`,
      createdAt: iso,
      updatedAt: iso,
      revisions: [],
    },
    'nb-templates': {
      id: 'nb-templates',
      title: 'Templates',
      icon: '📋',
      tags: [],
      content: '',
      createdAt: iso,
      updatedAt: iso,
      revisions: [],
    },
    'nb-tpl-meeting': {
      id: 'nb-tpl-meeting',
      title: 'Meeting notes',
      icon: '📝',
      tags: ['meeting'],
      isTemplate: true,
      content: `## Attendees\n\n- \n\n## Agenda\n\n- [ ] \n\n## Decisions\n\n- \n\n## Action items\n\n- [ ] \n`,
      createdAt: iso,
      updatedAt: iso,
      revisions: [],
    },
    'nb-journal': {
      id: 'nb-journal',
      title: 'Journal',
      icon: '📓',
      tags: [],
      content: '',
      createdAt: iso,
      updatedAt: iso,
      revisions: [],
    },
    'nb-j-year': {
      id: 'nb-j-year',
      title: year,
      icon: '📅',
      tags: [],
      content: '',
      createdAt: iso,
      updatedAt: iso,
      revisions: [],
    },
    'nb-j-month': {
      id: 'nb-j-month',
      title: monthLabel,
      icon: '🗓️',
      tags: [],
      content: '',
      createdAt: iso,
      updatedAt: iso,
      revisions: [],
    },
    'nb-j-today': {
      id: 'nb-j-today',
      title: dayLabel,
      icon: '📅',
      tags: ['daily'],
      dayKey,
      content: `## Plan\n\n- [ ] Check priority messages\n- [ ] Review [[Launch plan]]\n- [x] Set up workspace notebook\n\n## Notes\n\nClick **Insert agenda** in the right panel to copy today's calendar events here.\n`,
      createdAt: iso,
      updatedAt: iso,
      revisions: [],
    },
  };

  const placements: NotebookPlacement[] = [
    { id: 'pl-projects', noteId: 'nb-projects', parentId: null, order: 0 },
    { id: 'pl-launch', noteId: 'nb-launch', parentId: 'nb-projects', order: 0 },
    { id: 'pl-design', noteId: 'nb-design', parentId: 'nb-projects', order: 1 },
    { id: 'pl-templates', noteId: 'nb-templates', parentId: null, order: 1 },
    { id: 'pl-tpl-meeting', noteId: 'nb-tpl-meeting', parentId: 'nb-templates', order: 0 },
    { id: 'pl-journal', noteId: 'nb-journal', parentId: null, order: 2 },
    { id: 'pl-j-year', noteId: 'nb-j-year', parentId: 'nb-journal', order: 0 },
    { id: 'pl-j-month', noteId: 'nb-j-month', parentId: 'nb-j-year', order: 0 },
    { id: 'pl-j-today', noteId: 'nb-j-today', parentId: 'nb-j-month', order: 0 },
  ];

  const tabs: NotebookTab[] = [
    { id: 'tab-1', noteId: 'nb-launch' },
    { id: 'tab-2', noteId: 'nb-j-today' },
    { id: 'tab-3', noteId: 'nb-design' },
  ];

  return {
    notes,
    placements,
    tabs,
    activeTabId: 'tab-2',
    expandedIds: ['pl-projects', 'pl-journal', 'pl-j-year', 'pl-j-month'],
    treeWidth: 260,
    sidePanelWidth: 276,
    sidePanelOpen: true,
  };
}

function loadPersisted(): PersistedNotebookState {
  if (typeof window === 'undefined') return buildSeedState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildSeedState();
    const parsed = JSON.parse(raw) as Partial<PersistedNotebookState>;
    if (!parsed.notes || !Array.isArray(parsed.placements)) return buildSeedState();
    return {
      notes: parsed.notes,
      placements: parsed.placements,
      tabs: Array.isArray(parsed.tabs) ? parsed.tabs : [],
      activeTabId: parsed.activeTabId ?? null,
      expandedIds: Array.isArray(parsed.expandedIds) ? parsed.expandedIds : [],
      treeWidth: typeof parsed.treeWidth === 'number' ? parsed.treeWidth : 260,
      sidePanelWidth: typeof parsed.sidePanelWidth === 'number' ? parsed.sidePanelWidth : 276,
      sidePanelOpen: typeof parsed.sidePanelOpen === 'boolean' ? parsed.sidePanelOpen : true,
    };
  } catch {
    return buildSeedState();
  }
}

function savePersisted(s: PersistedNotebookState) {
  if (typeof window === 'undefined') return;
  try {
    const payload: PersistedNotebookState = {
      notes: s.notes,
      placements: s.placements,
      tabs: s.tabs,
      activeTabId: s.activeTabId,
      expandedIds: s.expandedIds,
      treeWidth: s.treeWidth,
      sidePanelWidth: s.sidePanelWidth,
      sidePanelOpen: s.sidePanelOpen,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage quota or privacy mode
  }
}

function sortTabsPinnedFirst(tabs: NotebookTab[]): NotebookTab[] {
  return [...tabs.filter((t) => t.pinned), ...tabs.filter((t) => !t.pinned)];
}

export const useNotebookStore = create<NotebookStore>((set, get) => {
  const initial = loadPersisted();

  const updateAndSave = (fn: (s: NotebookStore) => Partial<NotebookStore>) => {
    set((s) => {
      const patch = fn(s);
      const next = { ...s, ...patch };
      savePersisted(next);
      return patch;
    });
  };

  return {
    ...initial,
    lastClosedNoteIds: [],

    createNote: (input = {}) => {
      const state = get();
      const now = new Date().toISOString();
      const template = input.templateId ? state.notes[input.templateId] : undefined;
      const noteId = uid('note');
      const note: NotebookNote = {
        id: noteId,
        title: input.title ?? template?.title ?? 'Untitled note',
        content: input.content ?? template?.content ?? '',
        icon: input.icon ?? template?.icon,
        tags: input.tags ?? (template ? [...template.tags] : []),
        dayKey: input.dayKey,
        isCodeNote: input.isCodeNote ?? template?.isCodeNote,
        codeLanguage: input.codeLanguage ?? template?.codeLanguage,
        createdAt: now,
        updatedAt: now,
        revisions: [],
      };

      const parentId = input.parentId ?? null;
      const siblings = getChildPlacements(state.placements, state.notes, parentId);
      const maxOrder = siblings.reduce((m, p) => Math.max(m, p.order), -1);
      const placement: NotebookPlacement = {
        id: uid('pl'),
        noteId,
        parentId,
        order: maxOrder + 1,
      };

      updateAndSave((s) => {
        const nextNotes: Record<string, NotebookNote> = { ...s.notes, [noteId]: note };
        const nextPlacements = [...s.placements, placement];
        const nextExpanded = new Set(s.expandedIds);
        if (parentId) {
          for (const p of s.placements) {
            if (p.noteId === parentId) nextExpanded.add(p.id);
          }
        }

        // Copy child notes if created from template
        if (template) {
          const copyChildren = (srcParentId: string, dstParentId: string) => {
            const kids = getChildPlacements(s.placements, s.notes, srcParentId);
            kids.forEach((kid, idx) => {
              const srcNote = s.notes[kid.noteId];
              if (!srcNote) return;
              const copyId = uid('note');
              nextNotes[copyId] = {
                ...srcNote,
                id: copyId,
                isTemplate: false,
                isDayTemplate: false,
                createdAt: now,
                updatedAt: now,
                revisions: [],
              };
              nextPlacements.push({
                id: uid('pl'),
                noteId: copyId,
                parentId: dstParentId,
                order: idx,
                prefix: kid.prefix,
              });
              copyChildren(srcNote.id, copyId);
            });
          };
          copyChildren(template.id, noteId);
        }

        let nextTabs = s.tabs;
        let nextActive = s.activeTabId;
        if (input.openInTab !== false) {
          const newTab: NotebookTab = { id: uid('tab'), noteId };
          const active = s.tabs.find((t) => t.id === s.activeTabId);
          if (active && !active.pinned) {
            nextTabs = s.tabs.map((t) => (t.id === active.id ? { ...t, noteId } : t));
            nextActive = active.id;
          } else {
            nextTabs = sortTabsPinnedFirst([...s.tabs, newTab]);
            nextActive = newTab.id;
          }
        }

        return {
          notes: nextNotes,
          placements: nextPlacements,
          expandedIds: Array.from(nextExpanded),
          tabs: nextTabs,
          activeTabId: nextActive,
        };
      });

      return note;
    },

    updateNote: (id, patch, opts) => {
      updateAndSave((s) => {
        const existing = s.notes[id];
        if (!existing) return {};
        const now = new Date().toISOString();
        const nextRevisions = [...existing.revisions];

        const contentChanged = patch.content !== undefined && patch.content !== existing.content;
        if (contentChanged && existing.content.trim().length > 0) {
          const lastRev = nextRevisions[0];
          const lastMs = lastRev ? new Date(lastRev.createdAt).getTime() : 0;
          const elapsed = Date.now() - lastMs;
          const delta = Math.abs((patch.content?.length ?? 0) - existing.content.length);
          const largeDrop = existing.content.length > 0 && (existing.content.length - (patch.content?.length ?? 0)) > Math.max(300, existing.content.length * 0.3);
          const sameAsLast = lastRev && lastRev.content === existing.content;

          if (!sameAsLast && (opts?.forceRevision || largeDrop || elapsed > 10 * 60_000 || delta > 400)) {
            nextRevisions.unshift({
              id: uid('rev'),
              title: existing.title,
              content: existing.content,
              createdAt: now,
              reason: opts?.reason ?? (largeDrop ? 'Large edit' : 'Auto-saved'),
            });
            // Keep pinned + newest 25
            const pinned = nextRevisions.filter((r) => r.pinned);
            const unpinned = nextRevisions.filter((r) => !r.pinned).slice(0, 25);
            nextRevisions.length = 0;
            nextRevisions.push(...[...pinned, ...unpinned].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
          }
        }

        return {
          notes: {
            ...s.notes,
            [id]: { ...existing, ...patch, updatedAt: now, revisions: nextRevisions },
          },
        };
      });
    },

    addTag: (noteId, rawTag) => {
      const clean = rawTag.trim().replace(/^#+/, '');
      if (!clean) return;
      updateAndSave((s) => {
        const note = s.notes[noteId];
        if (!note || note.tags.some((t) => t.toLowerCase() === clean.toLowerCase())) return {};
        return {
          notes: {
            ...s.notes,
            [noteId]: { ...note, tags: [...note.tags, clean], updatedAt: new Date().toISOString() },
          },
        };
      });
    },

    removeTag: (noteId, tag) => {
      updateAndSave((s) => {
        const note = s.notes[noteId];
        if (!note) return {};
        return {
          notes: {
            ...s.notes,
            [noteId]: { ...note, tags: note.tags.filter((t) => t !== tag), updatedAt: new Date().toISOString() },
          },
        };
      });
    },

    toggleTemplate: (noteId) => {
      updateAndSave((s) => {
        const note = s.notes[noteId];
        if (!note) return {};
        const nextIsTemplate = !note.isTemplate;
        return {
          notes: {
            ...s.notes,
            [noteId]: {
              ...note,
              isTemplate: nextIsTemplate,
              isDayTemplate: nextIsTemplate ? note.isDayTemplate : false,
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },

    setDayTemplate: (noteId) => {
      updateAndSave((s) => {
        const nextNotes: Record<string, NotebookNote> = {};
        for (const [k, n] of Object.entries(s.notes)) {
          nextNotes[k] = {
            ...n,
            isDayTemplate: k === noteId ? !n.isDayTemplate : false,
            isTemplate: k === noteId ? true : n.isTemplate,
          };
        }
        return { notes: nextNotes };
      });
    },

    toggleExpanded: (placementId) => {
      updateAndSave((s) => {
        const setIds = new Set(s.expandedIds);
        if (setIds.has(placementId)) setIds.delete(placementId);
        else setIds.add(placementId);
        return { expandedIds: Array.from(setIds) };
      });
    },

    setExpanded: (placementId, expanded) => {
      updateAndSave((s) => {
        const setIds = new Set(s.expandedIds);
        if (expanded) setIds.add(placementId);
        else setIds.delete(placementId);
        return { expandedIds: Array.from(setIds) };
      });
    },

    movePlacement: (placementId, targetParentId, beforePlacementId) => {
      updateAndSave((s) => {
        const moving = s.placements.find((p) => p.id === placementId);
        if (!moving) return {};
        if (targetParentId && isDescendantOf(s.placements, targetParentId, moving.noteId)) {
          return {};
        }

        const siblings = s.placements
          .filter((p) => p.parentId === targetParentId && p.id !== placementId)
          .sort((a, b) => a.order - b.order);

        let insertIdx = siblings.length;
        if (beforePlacementId) {
          const found = siblings.findIndex((p) => p.id === beforePlacementId);
          if (found >= 0) insertIdx = found;
        }
        siblings.splice(insertIdx, 0, { ...moving, parentId: targetParentId });

        const updatedById = new Map<string, NotebookPlacement>();
        siblings.forEach((p, idx) => updatedById.set(p.id, { ...p, order: idx }));

        const nextPlacements = s.placements.map((p) => updatedById.get(p.id) ?? p);
        const nextExpanded = new Set(s.expandedIds);
        if (targetParentId) {
          for (const p of s.placements) {
            if (p.noteId === targetParentId) nextExpanded.add(p.id);
          }
        }
        return { placements: nextPlacements, expandedIds: Array.from(nextExpanded) };
      });
    },

    cloneNote: (noteId, targetParentId) => {
      const state = get();
      if (!state.notes[noteId]) return null;
      if (targetParentId && isDescendantOf(state.placements, targetParentId, noteId)) return null;
      if (state.placements.some((p) => p.noteId === noteId && p.parentId === targetParentId)) return null;

      const siblings = getChildPlacements(state.placements, state.notes, targetParentId);
      const maxOrder = siblings.reduce((m, p) => Math.max(m, p.order), -1);
      const placement: NotebookPlacement = {
        id: uid('pl'),
        noteId,
        parentId: targetParentId,
        order: maxOrder + 1,
      };
      updateAndSave((s) => ({ placements: [...s.placements, placement] }));
      return placement;
    },

    setPlacementPrefix: (placementId, prefix) => {
      updateAndSave((s) => ({
        placements: s.placements.map((p) =>
          p.id === placementId ? { ...p, prefix: prefix.trim() || undefined } : p
        ),
      }));
    },

    removePlacement: (placementId) => {
      const state = get();
      const target = state.placements.find((p) => p.id === placementId);
      if (!target) return { trashed: false, noteId: '' };
      const allForNote = state.placements.filter((p) => p.noteId === target.noteId);
      if (allForNote.length <= 1) {
        get().trashNote(target.noteId);
        return { trashed: true, noteId: target.noteId };
      }
      updateAndSave((s) => ({
        placements: s.placements.filter((p) => p.id !== placementId),
      }));
      return { trashed: false, noteId: target.noteId };
    },

    trashNote: (noteId) => {
      const trashedIds: string[] = [];
      updateAndSave((s) => {
        const now = new Date().toISOString();
        const nextNotes = { ...s.notes };
        const queue = [noteId];
        while (queue.length > 0) {
          const curr = queue.shift()!;
          const note = nextNotes[curr];
          if (!note || note.trashedAt) continue;
          nextNotes[curr] = { ...note, trashedAt: now };
          trashedIds.push(curr);
          const children = s.placements.filter((p) => p.parentId === curr);
          for (const child of children) {
            const otherActiveParents = s.placements.filter(
              (p) =>
                p.noteId === child.noteId &&
                p.parentId !== curr &&
                p.parentId &&
                nextNotes[p.parentId] &&
                !nextNotes[p.parentId].trashedAt
            );
            if (otherActiveParents.length === 0) queue.push(child.noteId);
          }
        }

        const nextTabs = s.tabs.filter((t) => !t.noteId || !trashedIds.includes(t.noteId));
        let nextActive = s.activeTabId;
        if (!nextTabs.some((t) => t.id === nextActive)) {
          nextActive = nextTabs[0]?.id ?? null;
        }
        return { notes: nextNotes, tabs: nextTabs, activeTabId: nextActive };
      });
      return trashedIds;
    },

    restoreNote: (noteId) => {
      updateAndSave((s) => {
        const nextNotes = { ...s.notes };
        const queue = [noteId];
        while (queue.length > 0) {
          const curr = queue.shift()!;
          const note = nextNotes[curr];
          if (!note) continue;
          nextNotes[curr] = { ...note, trashedAt: undefined };
          const children = s.placements.filter((p) => p.parentId === curr);
          for (const c of children) {
            if (nextNotes[c.noteId]?.trashedAt) queue.push(c.noteId);
          }
        }

        // If parent is missing/trashed, reparent placement to root
        const nextPlacements = s.placements.map((p) => {
          if (p.noteId !== noteId) return p;
          if (p.parentId && (!nextNotes[p.parentId] || nextNotes[p.parentId].trashedAt)) {
            return { ...p, parentId: null };
          }
          return p;
        });

        return { notes: nextNotes, placements: nextPlacements };
      });
    },

    deleteForever: (noteId) => {
      updateAndSave((s) => {
        const nextNotes = { ...s.notes };
        delete nextNotes[noteId];
        const nextPlacements = s.placements.filter((p) => p.noteId !== noteId && p.parentId !== noteId);
        return { notes: nextNotes, placements: nextPlacements };
      });
    },

    emptyTrash: () => {
      updateAndSave((s) => {
        const trashed = new Set(Object.values(s.notes).filter((n) => n.trashedAt).map((n) => n.id));
        const nextNotes: Record<string, NotebookNote> = {};
        for (const [k, n] of Object.entries(s.notes)) {
          if (!trashed.has(k)) nextNotes[k] = n;
        }
        const nextPlacements = s.placements.filter((p) => !trashed.has(p.noteId));
        return { notes: nextNotes, placements: nextPlacements };
      });
    },

    restoreRevision: (noteId, revId) => {
      const note = get().notes[noteId];
      const rev = note?.revisions.find((r) => r.id === revId);
      if (!note || !rev) return;
      get().updateNote(noteId, { title: rev.title, content: rev.content }, { forceRevision: true, reason: 'Before restore' });
    },

    togglePinRevision: (noteId, revId) => {
      updateAndSave((s) => {
        const note = s.notes[noteId];
        if (!note) return {};
        return {
          notes: {
            ...s.notes,
            [noteId]: {
              ...note,
              revisions: note.revisions.map((r) => (r.id === revId ? { ...r, pinned: !r.pinned } : r)),
            },
          },
        };
      });
    },

    openOrCreateDayNote: (date, opts) => {
      const state = get();
      const dayKey = format(date, 'yyyy-MM-dd');
      const existing = Object.values(state.notes).find((n) => !n.trashedAt && n.dayKey === dayKey);
      if (existing) {
        get().openNoteInTab(existing.id, opts);
        return existing;
      }

      const yearStr = format(date, 'yyyy');
      const monthStr = `${format(date, 'MM')} - ${format(date, 'MMMM')}`;
      const dayStr = `${format(date, 'dd')} - ${format(date, 'EEEE')}`;

      const findChildByTitle = (parentId: string | null, title: string) =>
        getChildPlacements(get().placements, get().notes, parentId)
          .map((p) => get().notes[p.noteId])
          .find((n) => n && n.title === title);

      let journal = findChildByTitle(null, 'Journal');
      if (!journal) journal = get().createNote({ parentId: null, title: 'Journal', icon: '📓', openInTab: false });

      let yearNote = findChildByTitle(journal.id, yearStr);
      if (!yearNote) yearNote = get().createNote({ parentId: journal.id, title: yearStr, icon: '📅', openInTab: false });

      let monthNote = findChildByTitle(yearNote.id, monthStr);
      if (!monthNote) monthNote = get().createNote({ parentId: yearNote.id, title: monthStr, icon: '🗓️', openInTab: false });

      const dayTemplate = Object.values(get().notes).find((n) => !n.trashedAt && n.isDayTemplate);
      const created = get().createNote({
        parentId: monthNote.id,
        title: dayStr,
        icon: '📅',
        tags: ['daily'],
        dayKey,
        templateId: dayTemplate?.id,
        content: dayTemplate ? undefined : `## Plan\n\n- [ ] \n\n## Notes\n\n`,
        openInTab: false,
      });

      get().openNoteInTab(created.id, opts);
      return created;
    },

    openNoteInTab: (noteId, opts) => {
      updateAndSave((s) => {
        if (!s.notes[noteId] || s.notes[noteId].trashedAt) return {};
        const existingTab = s.tabs.find((t) => t.noteId === noteId);
        if (existingTab) {
          return opts?.background ? {} : { activeTabId: existingTab.id };
        }
        if (opts?.newTab) {
          const newTab: NotebookTab = { id: uid('tab'), noteId };
          return {
            tabs: sortTabsPinnedFirst([...s.tabs, newTab]),
            activeTabId: opts.background ? s.activeTabId : newTab.id,
          };
        }

        const active = s.tabs.find((t) => t.id === s.activeTabId);
        if (active && !active.pinned) {
          return {
            tabs: s.tabs.map((t) => (t.id === active.id ? { ...t, noteId } : t)),
            activeTabId: active.id,
          };
        }
        const newTab: NotebookTab = { id: uid('tab'), noteId };
        return { tabs: sortTabsPinnedFirst([...s.tabs, newTab]), activeTabId: newTab.id };
      });
    },

    openEmptyTab: () => {
      updateAndSave((s) => {
        const newTab: NotebookTab = { id: uid('tab'), noteId: null };
        return { tabs: sortTabsPinnedFirst([...s.tabs, newTab]), activeTabId: newTab.id };
      });
    },

    closeTab: (tabId) => {
      updateAndSave((s) => {
        const idx = s.tabs.findIndex((t) => t.id === tabId);
        if (idx === -1) return {};
        const closing = s.tabs[idx];
        const nextTabs = s.tabs.filter((t) => t.id !== tabId);
        let nextActive = s.activeTabId;
        if (s.activeTabId === tabId) {
          nextActive = nextTabs[Math.min(idx, nextTabs.length - 1)]?.id ?? null;
        }
        const closed = closing.noteId ? [closing.noteId, ...s.lastClosedNoteIds].slice(0, 15) : s.lastClosedNoteIds;
        return { tabs: nextTabs, activeTabId: nextActive, lastClosedNoteIds: closed };
      });
    },

    closeOtherTabs: (tabId) => {
      updateAndSave((s) => ({
        tabs: s.tabs.filter((t) => t.id === tabId || t.pinned),
        activeTabId: tabId,
      }));
    },

    closeTabsRight: (tabId) => {
      updateAndSave((s) => {
        const idx = s.tabs.findIndex((t) => t.id === tabId);
        if (idx === -1) return {};
        const nextTabs = s.tabs.filter((t, i) => i <= idx || t.pinned);
        const nextActive = nextTabs.some((t) => t.id === s.activeTabId) ? s.activeTabId : tabId;
        return { tabs: nextTabs, activeTabId: nextActive };
      });
    },

    closeAllTabs: () => {
      updateAndSave((s) => {
        const nextTabs = s.tabs.filter((t) => t.pinned);
        return { tabs: nextTabs, activeTabId: nextTabs[0]?.id ?? null };
      });
    },

    reopenClosedTab: () => {
      const closed = get().lastClosedNoteIds;
      const nextNoteId = closed.find((id) => get().notes[id] && !get().notes[id].trashedAt);
      if (!nextNoteId) return;
      set((s) => ({ lastClosedNoteIds: s.lastClosedNoteIds.filter((id) => id !== nextNoteId) }));
      get().openNoteInTab(nextNoteId, { newTab: true });
    },

    togglePinTab: (tabId) => {
      updateAndSave((s) => ({
        tabs: sortTabsPinnedFirst(s.tabs.map((t) => (t.id === tabId ? { ...t, pinned: !t.pinned } : t))),
      }));
    },

    reorderTabs: (fromId, toId) => {
      if (fromId === toId) return;
      updateAndSave((s) => {
        const fromIdx = s.tabs.findIndex((t) => t.id === fromId);
        const toIdx = s.tabs.findIndex((t) => t.id === toId);
        if (fromIdx === -1 || toIdx === -1) return {};
        const copy = [...s.tabs];
        const [moved] = copy.splice(fromIdx, 1);
        copy.splice(toIdx, 0, moved);
        return { tabs: sortTabsPinnedFirst(copy) };
      });
    },

    cycleTab: (dir) => {
      const { tabs, activeTabId } = get();
      if (tabs.length < 2) return;
      const idx = tabs.findIndex((t) => t.id === activeTabId);
      const nextIdx = (idx + dir + tabs.length) % tabs.length;
      updateAndSave(() => ({ activeTabId: tabs[nextIdx].id }));
    },

    setActiveTab: (tabId) => updateAndSave(() => ({ activeTabId: tabId })),
    setTreeWidth: (treeWidth) => updateAndSave(() => ({ treeWidth: Math.min(420, Math.max(200, treeWidth)) })),
    setSidePanelWidth: (sidePanelWidth) => updateAndSave(() => ({ sidePanelWidth: Math.min(420, Math.max(220, sidePanelWidth)) })),
    setSidePanelOpen: (sidePanelOpen) => updateAndSave(() => ({ sidePanelOpen })),
  };
});
