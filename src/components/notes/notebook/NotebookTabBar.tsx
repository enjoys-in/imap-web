'use client';

import React, { useState } from 'react';
import { FileText, Pin, Plus, X } from '@/components/ui/icons';
import type { NotebookNote, NotebookTab } from '@/lib/notebookUtils';
import { cn } from '@/lib/utils';

interface NotebookTabBarProps {
  tabs: NotebookTab[];
  activeTabId: string | null;
  notes: Record<string, NotebookNote>;
  onSelectTab: (tabId: string) => void;
  onNewTab: () => void;
  onCloseTab: (tabId: string) => void;
  onCloseOthers: (tabId: string) => void;
  onCloseRight: (tabId: string) => void;
  onCloseAll: () => void;
  onReopenClosed: () => void;
  onTogglePin: (tabId: string) => void;
  onReorder: (fromId: string, toId: string) => void;
}

export function NotebookTabBar({
  tabs,
  activeTabId,
  notes,
  onSelectTab,
  onNewTab,
  onCloseTab,
  onCloseOthers,
  onCloseRight,
  onCloseAll,
  onReopenClosed,
  onTogglePin,
  onReorder,
}: NotebookTabBarProps) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ tabId: string; x: number; y: number } | null>(null);

  const menuTab = menu ? tabs.find((t) => t.id === menu.tabId) : null;

  return (
    <div
      className="hidden md:flex items-center h-9 px-1 border-b border-line bg-surface shrink-0 select-none overflow-x-auto"
      onClick={() => setMenu(null)}
    >
      <div className="flex items-center gap-0.5 min-w-0">
        {tabs.map((tab) => {
          const note = tab.noteId ? notes[tab.noteId] : undefined;
          const isActive = tab.id === activeTabId;
          const title = note?.title || 'New tab';

          return (
            <div
              key={tab.id}
              draggable
              onDragStart={() => setDragId(tab.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragId && dragId !== tab.id) onReorder(dragId, tab.id);
                setDragId(null);
              }}
              onDragEnd={() => setDragId(null)}
              onClick={() => onSelectTab(tab.id)}
              onAuxClick={(e) => {
                if (e.button === 1) {
                  e.preventDefault();
                  onCloseTab(tab.id);
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                setMenu({ tabId: tab.id, x: e.clientX, y: e.clientY });
              }}
              title={title}
              className={cn(
                'group flex items-center gap-1.5 h-7 px-2.5 rounded-t-md text-xs transition-colors cursor-pointer shrink-0 border-t border-x',
                tab.pinned ? 'max-w-[110px]' : 'max-w-[190px] min-w-[96px]',
                isActive
                  ? 'bg-canvas text-fg font-medium border-line relative top-px pb-px'
                  : 'bg-transparent text-fg-muted border-transparent hover:bg-hover hover:text-fg'
              )}
            >
              {tab.pinned && <Pin className="w-3 h-3 text-accent-fg shrink-0" />}
              <span className="shrink-0 text-xs leading-none">
                {note?.icon || <FileText className="w-3.5 h-3.5 text-fg-muted" />}
              </span>
              <span className="truncate flex-1">{title}</span>
              {!tab.pinned && (
                <button
                  type="button"
                  aria-label={`Close ${title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onCloseTab(tab.id);
                  }}
                  className={cn(
                    'p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-fg-muted hover:text-fg shrink-0 cursor-pointer',
                    isActive ? 'opacity-80' : 'opacity-0 group-hover:opacity-100'
                  )}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={onNewTab}
          title="New empty tab"
          className="h-7 w-7 flex items-center justify-center rounded-md text-fg-muted hover:text-fg hover:bg-hover cursor-pointer shrink-0 ml-0.5"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {menu && menuTab && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenu(null)} />
          <div
            role="menu"
            style={{ left: menu.x, top: menu.y }}
            className="fixed z-50 w-48 py-1 rounded-lg border border-line-strong bg-elevated shadow-xl text-xs text-fg"
          >
            <button
              type="button"
              onClick={() => { onTogglePin(menu.tabId); setMenu(null); }}
              className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
            >
              {menuTab.pinned ? 'Unpin tab' : 'Pin tab'}
            </button>
            <button
              type="button"
              onClick={() => { onCloseTab(menu.tabId); setMenu(null); }}
              className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => { onCloseOthers(menu.tabId); setMenu(null); }}
              className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
            >
              Close other tabs
            </button>
            <button
              type="button"
              onClick={() => { onCloseRight(menu.tabId); setMenu(null); }}
              className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
            >
              Close tabs to the right
            </button>
            <button
              type="button"
              onClick={() => { onCloseAll(); setMenu(null); }}
              className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
            >
              Close all tabs
            </button>
            <div className="my-1 border-t border-line" />
            <button
              type="button"
              onClick={() => { onReopenClosed(); setMenu(null); }}
              className="w-full text-left px-3 py-1.5 hover:bg-hover cursor-pointer"
            >
              Reopen closed tab
            </button>
          </div>
        </>
      )}
    </div>
  );
}
