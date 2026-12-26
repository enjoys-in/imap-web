'use client';

import React from 'react';
import { History, X } from '@/components/ui/icons';
import { useSearchHistoryStore } from '@/stores/useSearchHistoryStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

interface TopHeaderSearchHistoryProps {
  /** Text typed so far; entries are filtered by it. */
  query: string;
  onPick: (query: string) => void;
}

const MAX_SHOWN = 6;

/** Recent searches in the search drop-down (Settings > Search > Keep search history). */
export function TopHeaderSearchHistory({ query, onPick }: TopHeaderSearchHistoryProps) {
  const entries = useSearchHistoryStore((s) => s.entries);
  const remove = useSearchHistoryStore((s) => s.remove);
  const enabled = useGeneralSettingsStore((s) => s.saveSearchHistory);

  const q = query.trim().toLowerCase();
  const shown = entries.filter((e) => !q || (e.toLowerCase().includes(q) && e.toLowerCase() !== q)).slice(0, MAX_SHOWN);
  if (!enabled || shown.length === 0) return null;

  return (
    <div className="mb-2 pb-1.5 border-b border-neutral-100 dark:border-neutral-800">
      <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
        <History className="w-3 h-3 text-[#0078d4]" />
        <span>Recent searches</span>
      </div>
      <ul>
        {shown.map((entry) => (
          <li key={entry} className="group flex items-center rounded hover:bg-neutral-100 dark:hover:bg-neutral-800">
            <button
              type="button"
              onClick={() => onPick(entry)}
              className="flex-1 min-w-0 text-left px-2 py-1.5 truncate cursor-pointer"
            >
              {entry}
            </button>
            <button
              type="button"
              onClick={() => remove(entry)}
              title="Remove from history"
              aria-label={`Remove ${entry} from search history`}
              className="p-1 mr-1 rounded text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
