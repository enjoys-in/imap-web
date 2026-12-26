'use client';

import React, { useState } from 'react';
import { Bookmark, Clock, CloudOff, Plus, Trash2 } from 'lucide-react';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';
import { useOutboxStore } from '@/stores/useOutboxStore';
import { useMailStore } from '@/stores';

export function SidebarSmartFolders() {
  const savedSearches = useInboxWorkflowStore((s) => s.savedSearches);
  const addSavedSearch = useInboxWorkflowStore((s) => s.addSavedSearch);
  const removeSavedSearch = useInboxWorkflowStore((s) => s.removeSavedSearch);
  const setSearchQuery = useMailStore((s) => s.setSearchQuery);
  const executeServerSearch = useMailStore((s) => s.executeServerSearch);
  const currentSearch = useMailStore((s) => s.searchQuery);

  const items = useOutboxStore((s) => s.items);
  const openModal = useOutboxStore((s) => s.openModal);

  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');

  const scheduledCount = items.filter((i) => i.status === 'scheduled').length;
  const outboxCount = items.filter((i) => i.status === 'outbox').length;

  const handleSave = () => {
    if (!query.trim()) return;
    addSavedSearch(name.trim() || query.trim(), query.trim());
    setName('');
    setQuery('');
    setIsAdding(false);
  };

  return (
    <div className="space-y-1.5 pt-2 border-t border-neutral-200 dark:border-neutral-800/80 text-xs">
      {/* Queues: Scheduled Send & Offline Outbox */}
      <button
        type="button"
        onClick={() => openModal('scheduled')}
        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate"><Clock className="w-3.5 h-3.5 text-blue-500" /><span>Scheduled</span></span>
        {scheduledCount > 0 && <span className="text-[10px] font-semibold px-1.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300">{scheduledCount}</span>}
      </button>

      <button
        type="button"
        onClick={() => openModal('outbox')}
        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate"><CloudOff className="w-3.5 h-3.5 text-amber-500" /><span>Outbox</span></span>
        {outboxCount > 0 && <span className="text-[10px] font-semibold px-1.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300">{outboxCount}</span>}
      </button>

      {/* Saved Searches / Smart Folders */}
      <div className="pt-2">
        <div className="flex items-center justify-between px-2 mb-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Smart Folders</span>
          <button
            type="button"
            onClick={() => {
              setQuery(currentSearch || '');
              setIsAdding((v) => !v);
            }}
            title="Save smart search folder"
            className="p-0.5 text-neutral-400 hover:text-[#0078d4] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {isAdding && (
          <div className="p-2 mb-1 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#222222] space-y-1.5">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Folder name" className="w-full h-6 px-2 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent text-[11px]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="from:alex has:attachment" className="w-full h-6 px-2 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent text-[11px] font-mono" />
            <div className="flex justify-end gap-1">
              <button type="button" onClick={() => setIsAdding(false)} className="px-2 py-0.5 text-[10px] text-neutral-500 cursor-pointer">Cancel</button>
              <button type="button" onClick={handleSave} className="px-2 py-0.5 text-[10px] bg-[#0078d4] text-white rounded cursor-pointer">Save</button>
            </div>
          </div>
        )}

        <div className="space-y-0.5">
          {savedSearches.map((sf) => (
            <div key={sf.id} className="group flex items-center justify-between px-2 py-1 rounded-md hover:bg-neutral-200/70 dark:hover:bg-neutral-800">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery(sf.query);
                  void executeServerSearch(sf.query);
                }}
                title={sf.query}
                className="flex-1 flex items-center gap-2 truncate text-left text-neutral-600 dark:text-neutral-300 cursor-pointer"
              >
                <Bookmark className="w-3 h-3 text-[#0078d4] shrink-0" />
                <span className="truncate">{sf.name}</span>
              </button>
              <button
                type="button"
                onClick={() => removeSavedSearch(sf.id)}
                className="opacity-0 group-hover:opacity-100 p-0.5 text-neutral-400 hover:text-red-500 cursor-pointer"
                title="Remove smart folder"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
