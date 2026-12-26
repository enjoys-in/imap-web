'use client';

import React, { useState } from 'react';
import { Bookmark, Plus, Trash2 } from '@/components/ui/icons';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';
import { useMailStore } from '@/stores';
import { SidebarMailTools } from './SidebarMailTools';

export function SidebarSmartFolders() {
  const savedSearches = useInboxWorkflowStore((s) => s.savedSearches);
  const addSavedSearch = useInboxWorkflowStore((s) => s.addSavedSearch);
  const removeSavedSearch = useInboxWorkflowStore((s) => s.removeSavedSearch);
  const setSearchQuery = useMailStore((s) => s.setSearchQuery);
  const executeServerSearch = useMailStore((s) => s.executeServerSearch);
  const currentSearch = useMailStore((s) => s.searchQuery);

  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');

  const handleSave = () => {
    if (!query.trim()) return;
    addSavedSearch(name.trim() || query.trim(), query.trim());
    setName('');
    setQuery('');
    setIsAdding(false);
  };

  return (
    <div className="space-y-1.5 pt-2 border-t border-neutral-200 dark:border-neutral-800/80 text-xs">
      <SidebarMailTools />

      {/* Saved Searches / Smart Folders */}
      <div className="pt-2">
        <div className="flex items-center justify-between px-2 mb-1">
          <span className="text-[0.625rem] font-semibold uppercase tracking-wider text-neutral-400">Smart Folders</span>
          <button
            type="button"
            onClick={() => {
              setQuery(currentSearch || '');
              setIsAdding((v) => !v);
            }}
            title="Save smart search folder"
            className="p-0.5 text-neutral-400 hover:text-accent-fg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {isAdding && (
          <div className="p-2 mb-1 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-elevated space-y-1.5">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Folder name" className="w-full h-6 px-2 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent text-[0.6875rem]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="from:alex has:attachment" className="w-full h-6 px-2 rounded border border-neutral-300 dark:border-neutral-700 bg-transparent text-[0.6875rem] font-mono" />
            <div className="flex justify-end gap-1">
              <button type="button" onClick={() => setIsAdding(false)} className="px-2 py-0.5 text-[0.625rem] text-neutral-500 cursor-pointer">Cancel</button>
              <button type="button" onClick={handleSave} className="px-2 py-0.5 text-[0.625rem] bg-accent text-white rounded cursor-pointer">Save</button>
            </div>
          </div>
        )}

        <div className="space-y-0.5">
          {savedSearches.map((sf) => (
            <div key={sf.id} className="group flex items-center justify-between px-2 py-1 rounded-md hover:bg-neutral-200/70 dark:hover:bg-hover">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery(sf.query);
                  void executeServerSearch(sf.query);
                }}
                title={sf.query}
                className="flex-1 flex items-center gap-2 truncate text-left text-neutral-600 dark:text-neutral-300 cursor-pointer"
              >
                <Bookmark className="w-3 h-3 text-accent-fg shrink-0" />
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
