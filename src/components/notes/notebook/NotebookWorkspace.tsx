'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Menu, Plus, X } from '@/components/ui/icons';
import { useNotebookStore } from '@/stores/useNotebookStore';
import { useToastStore } from '@/stores/useToastStore';
import { ResizeHandle } from '@/components/ui/ResizeHandle';
import { NotebookTreeSidebar } from './NotebookTreeSidebar';
import { NotebookTabBar } from './NotebookTabBar';
import { NotebookEditorPane } from './NotebookEditorPane';
import { NotebookSidePanel } from './NotebookSidePanel';
import { NotebookJumpModal } from './NotebookJumpModal';

export function NotebookWorkspace() {
  const store = useNotebookStore();
  const addToast = useToastStore((s) => s.addToast);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const [jumpOpen, setJumpOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [jumpToLineRequest, setJumpToLineRequest] = useState<{ line: number; seq: number } | null>(null);

  const activeTab = store.tabs.find((t) => t.id === store.activeTabId) ?? null;
  const activeNote = activeTab?.noteId ? store.notes[activeTab.noteId] ?? null : null;

  // Global keyboard shortcuts inside Notes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setJumpOpen((v) => !v);
      } else if (e.altKey && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        store.reopenClosedTab();
      } else if (e.altKey && e.key.toLowerCase() === 'w') {
        if (store.activeTabId) {
          e.preventDefault();
          store.closeTab(store.activeTabId);
        }
      } else if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        store.cycleTab(1);
      } else if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        store.cycleTab(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [store]);

  const handleTrashNote = (noteId: string) => {
    const title = store.notes[noteId]?.title || 'Note';
    store.trashNote(noteId);
    addToast({
      title: 'Moved to Trash',
      description: `"${title}" can be restored from Trash in the sidebar.`,
      type: 'info',
    });
  };

  const handleSelectNote = (noteId: string, opts?: { newTab?: boolean; background?: boolean }) => {
    store.openNoteInTab(noteId, opts);
    setMobileDrawerOpen(false);
  };

  const handleInsertAgenda = (markdown: string) => {
    if (!activeNote) return;
    store.updateNote(activeNote.id, { content: `${activeNote.content}${markdown}` });
    addToast({ title: 'Agenda inserted', description: 'Copied calendar events into this day note.', type: 'success' });
  };

  if (!mounted) {
    return <div className="flex-1 h-full w-full bg-canvas" />;
  }

  return (
    <div className="flex-1 flex h-full w-full overflow-hidden bg-canvas text-fg relative">
      {/* Desktop Tree Sidebar */}
      <div className="hidden md:flex h-full shrink-0">
        <NotebookTreeSidebar
          notes={store.notes}
          placements={store.placements}
          expandedIds={store.expandedIds}
          activeNoteId={activeNote?.id ?? null}
          width={store.treeWidth}
          onSelectNote={handleSelectNote}
          onCreateNote={store.createNote}
          onOpenToday={() => store.openOrCreateDayNote(new Date())}
          onOpenJump={() => setJumpOpen(true)}
          onToggleExpand={store.toggleExpanded}
          onMovePlacement={store.movePlacement}
          onCloneNote={store.cloneNote}
          onRemovePlacement={store.removePlacement}
          onRenameNote={(id, title) => store.updateNote(id, { title })}
          onSetPrefix={store.setPlacementPrefix}
          onSetIcon={(id, icon) => store.updateNote(id, { icon: icon || undefined })}
          onToggleTemplate={store.toggleTemplate}
          onTrashNote={handleTrashNote}
          onRestoreNote={store.restoreNote}
          onDeleteForever={store.deleteForever}
          onEmptyTrash={store.emptyTrash}
          onToggleSidePanel={() => store.setSidePanelOpen(!store.sidePanelOpen)}
        />
        <ResizeHandle
          orientation="vertical"
          onResize={(dx) => store.setTreeWidth(store.treeWidth + dx)}
          onDoubleClick={() => store.setTreeWidth(260)}
        />
      </div>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div className="h-full max-w-[85vw] flex bg-surface shadow-2xl relative z-10">
            <NotebookTreeSidebar
              notes={store.notes}
              placements={store.placements}
              expandedIds={store.expandedIds}
              activeNoteId={activeNote?.id ?? null}
              width={276}
              onSelectNote={handleSelectNote}
              onCreateNote={(input) => {
                store.createNote(input);
                setMobileDrawerOpen(false);
              }}
              onOpenToday={() => {
                store.openOrCreateDayNote(new Date());
                setMobileDrawerOpen(false);
              }}
              onOpenJump={() => {
                setMobileDrawerOpen(false);
                setJumpOpen(true);
              }}
              onToggleExpand={store.toggleExpanded}
              onMovePlacement={store.movePlacement}
              onCloneNote={store.cloneNote}
              onRemovePlacement={store.removePlacement}
              onRenameNote={(id, title) => store.updateNote(id, { title })}
              onSetPrefix={store.setPlacementPrefix}
              onSetIcon={(id, icon) => store.updateNote(id, { icon: icon || undefined })}
              onToggleTemplate={store.toggleTemplate}
              onTrashNote={handleTrashNote}
              onRestoreNote={store.restoreNote}
              onDeleteForever={store.deleteForever}
              onEmptyTrash={store.emptyTrash}
              onToggleSidePanel={() => {
                store.setSidePanelOpen(!store.sidePanelOpen);
                setMobileDrawerOpen(false);
              }}
            />
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="absolute top-2.5 right-2.5 p-1 rounded-md bg-canvas border border-line text-fg-muted cursor-pointer"
              aria-label="Close drawer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 bg-black/45" onClick={() => setMobileDrawerOpen(false)} />
        </div>
      )}

      {/* Center Workspace */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Mobile Top Bar */}
        <div className="md:hidden h-11 px-2.5 border-b border-line bg-surface flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="p-1.5 rounded-md text-fg-secondary hover:bg-hover cursor-pointer"
            aria-label="Open notebook menu"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="text-xs font-semibold text-fg truncate flex-1">
            {activeNote ? `${activeNote.icon || ''} ${activeNote.title}` : 'Notebook'}
          </span>
          <button
            type="button"
            onClick={() => setJumpOpen(true)}
            className="px-2 py-1 rounded-md border border-line bg-canvas text-[11px] text-fg-muted cursor-pointer"
          >
            Jump
          </button>
        </div>

        {/* Desktop Tabs */}
        <NotebookTabBar
          tabs={store.tabs}
          activeTabId={store.activeTabId}
          notes={store.notes}
          onSelectTab={store.setActiveTab}
          onNewTab={store.openEmptyTab}
          onCloseTab={store.closeTab}
          onCloseOthers={store.closeOtherTabs}
          onCloseRight={store.closeTabsRight}
          onCloseAll={store.closeAllTabs}
          onReopenClosed={store.reopenClosedTab}
          onTogglePin={store.togglePinTab}
          onReorder={store.reorderTabs}
        />

        <NotebookEditorPane
          note={activeNote}
          notes={store.notes}
          placements={store.placements}
          sidePanelOpen={store.sidePanelOpen}
          jumpToLineRequest={jumpToLineRequest}
          onUpdateNote={store.updateNote}
          onAddTag={store.addTag}
          onRemoveTag={store.removeTag}
          onToggleTemplate={store.toggleTemplate}
          onSetDayTemplate={store.setDayTemplate}
          onTrashNote={handleTrashNote}
          onOpenNote={handleSelectNote}
          onToggleSidePanel={() => store.setSidePanelOpen(!store.sidePanelOpen)}
          onCreateChildNote={(parentId) => store.createNote({ parentId })}
        />
      </div>

      {/* Right Side Panel (Desktop) */}
      {store.sidePanelOpen && (
        <div className="hidden lg:flex h-full shrink-0">
          <ResizeHandle
            orientation="vertical"
            onResize={(dx) => store.setSidePanelWidth(store.sidePanelWidth - dx)}
            onDoubleClick={() => store.setSidePanelWidth(276)}
          />
          <NotebookSidePanel
            activeNote={activeNote}
            notes={store.notes}
            placements={store.placements}
            width={store.sidePanelWidth}
            onOpenDayNote={(date) => store.openOrCreateDayNote(date)}
            onOpenNote={(id) => handleSelectNote(id)}
            onJumpToLine={(line) => setJumpToLineRequest((prev) => ({ line, seq: (prev?.seq ?? 0) + 1 }))}
            onInsertAgenda={handleInsertAgenda}
            onRestoreRevision={store.restoreRevision}
            onTogglePinRevision={store.togglePinRevision}
          />
        </div>
      )}

      {/* Mobile FAB */}
      <button
        type="button"
        onClick={() => store.createNote({ parentId: null })}
        aria-label="New note"
        className="md:hidden fixed right-4 bottom-20 z-30 w-12 h-12 rounded-full bg-accent hover:bg-accent-hover text-white shadow-lg flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
      >
        <Plus className="w-5 h-5" />
      </button>

      {/* Ctrl+J Quick Jump Modal */}
      <NotebookJumpModal
        open={jumpOpen}
        notes={store.notes}
        placements={store.placements}
        onClose={() => setJumpOpen(false)}
        onOpenNote={handleSelectNote}
      />
    </div>
  );
}
