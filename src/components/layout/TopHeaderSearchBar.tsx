'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Search, Loader2, X, Sparkles } from '@/components/ui/icons';
import { useMailStore } from '@/stores';
import { SEARCH_OPERATOR_HINTS } from '@/lib/searchParser';
import { useSearchHistoryStore } from '@/stores/useSearchHistoryStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { TopHeaderSearchHistory } from './TopHeaderSearchHistory';

export function TopHeaderSearchBar() {
  const searchQuery = useMailStore((s) => s.searchQuery);
  const setSearchQuery = useMailStore((s) => s.setSearchQuery);
  const clearSearch = useMailStore((s) => s.clearSearch);
  const executeServerSearch = useMailStore((s) => s.executeServerSearch);
  const isSearchingServer = useMailStore((s) => s.isSearchingServer);
  const recordSearch = useSearchHistoryStore((s) => s.record);
  const searchScope = useGeneralSettingsStore((s) => s.searchScope);
  const includeDeleted = useGeneralSettingsStore((s) => s.includeDeletedInSearch && s.searchScope === 'all_folders');

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    if (!value.trim()) {
      clearSearch();
      return;
    }
    debounceTimerRef.current = setTimeout(() => {
      if (value.trim().length >= 2) {
        executeServerSearch(value.trim());
      }
    }, 450);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (searchQuery.trim()) {
        executeServerSearch(searchQuery.trim());
        recordSearch(searchQuery);
      }
      setIsSearchFocused(false);
    }
  };

  const handlePickHistory = (query: string) => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    setSearchQuery(query);
    executeServerSearch(query);
    recordSearch(query);
    setIsSearchFocused(false);
  };

  const handleInsertOperator = (prefix: string) => {
    handleSearchChange(searchQuery.trim() ? `${searchQuery.trim()} ${prefix}` : prefix);
    searchInputRef.current?.focus();
  };

  return (
    <div className="flex-1 max-w-xl mx-2 md:mx-4 z-10" ref={containerRef}>
      <div className="relative">
        {isSearchingServer ? (
          <Loader2 className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-accent-fg animate-spin pointer-events-none" />
        ) : (
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-header-fg/70 peer-focus:text-fg-muted pointer-events-none" />
        )}

        <input
          data-ui="search"
          ref={searchInputRef}
          type="search"
          value={searchQuery}
          onFocus={() => setIsSearchFocused(true)}
          onChange={(e) => handleSearchChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search mail: from:alex subject:invoice has:attachment or fuzzy keywords..."
          className="w-full h-8 pl-8 pr-20 rounded text-xs md:text-sm focus:outline-none transition-colors border"
        />

        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {searchQuery && (
            <button
              type="button"
              onClick={clearSearch}
              className="p-1 hover:bg-current/15 rounded-full text-fg-muted transition-colors cursor-pointer"
              title="Clear search"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <kbd
            onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}
            className="hidden md:inline px-1.5 py-0.5 rounded text-[0.625rem] font-mono bg-current/5 text-header-fg/80 border border-header-fg/20 cursor-pointer hover:bg-current/10 transition-colors"
            title="Open Command Palette"
          >
            Ctrl+K
          </kbd>
        </div>

        {isSearchFocused && (
          <div className="absolute left-0 right-0 top-full mt-1.5 max-md:fixed max-md:inset-x-2 max-md:top-[3.25rem] max-md:mt-0 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain bg-white dark:bg-neutral-900 rounded-lg shadow-xl border border-neutral-200 dark:border-neutral-800 p-2 text-xs text-neutral-800 dark:text-neutral-200 z-50 animate-in fade-in-50 duration-100">
            <TopHeaderSearchHistory query={searchQuery} onPick={handlePickHistory} />
            <div className="flex items-center gap-1.5 px-2 py-1 text-[0.6875rem] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-accent-fg" />
              <span>Search filters & operators</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mt-1">
              {SEARCH_OPERATOR_HINTS.map((hint) => (
                <button
                  key={hint.prefix}
                  type="button"
                  onClick={() => handleInsertOperator(hint.prefix)}
                  className="p-1.5 text-left rounded hover:bg-neutral-100 dark:hover:bg-hover border border-transparent hover:border-neutral-200 dark:hover:border-neutral-700 transition-colors group cursor-pointer"
                >
                  <span className="font-semibold text-accent-fg dark:text-accent-fg group-hover:underline block font-mono text-[0.6875rem]">
                    {hint.prefix}
                  </span>
                  <span className="text-[0.625rem] text-neutral-500 dark:text-neutral-400 truncate block">
                    {hint.label}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-2 pt-1.5 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[0.6875rem] text-neutral-400 px-2">
              <span>{searchScope === 'all_folders' ? 'Searching all folders' : 'Searching the current folder'}{includeDeleted ? ', including Deleted Items' : ''}</span>
              <span className="max-md:hidden">Press Enter to search</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
