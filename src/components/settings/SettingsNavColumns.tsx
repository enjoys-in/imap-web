'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, X } from '@/components/ui/icons';
import {
  SETTINGS_CATEGORIES,
  findActiveCategory,
  isActiveSubcategory,
} from './settingsNav';

export function SettingsNavColumns() {
  const pathname = usePathname();
  const [search, setSearch] = useState('');

  const activeCategory = findActiveCategory(pathname);

  const filteredCategories = SETTINGS_CATEGORIES.filter((cat) =>
    cat.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col sm:flex-row shrink-0 border-b sm:border-b-0 sm:border-r border-neutral-200 dark:border-line transition-colors">
      {/* Column 1: Main Categories */}
      <div className="w-full sm:w-48 bg-neutral-100 dark:bg-surface p-2.5 flex flex-col gap-1.5 shrink-0 border-b sm:border-b-0 sm:border-r border-neutral-200 dark:border-line transition-colors">
        {/* Search Input */}
        <div className="relative mb-1">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search settings"
            className="w-full h-7 pl-8 pr-7 bg-white dark:bg-elevated border border-neutral-300 dark:border-neutral-700/80 rounded text-xs text-neutral-800 dark:text-neutral-200 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-accent transition-colors"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Categories List */}
        <div className="space-y-0.5 overflow-y-auto">
          {filteredCategories.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory.id === cat.id;

            return (
              <Link
                key={cat.id}
                href={cat.href}
                data-ui="settings-nav-item"
                data-active={isActive ? 'true' : 'false'}
                className={`relative flex items-center gap-2.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                  isActive
                    ? 'text-accent-fg font-semibold bg-accent-soft dark:text-white dark:bg-elevated'
                    : 'text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-hover dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <span data-ui="active-bar" className="absolute left-0 top-1 bottom-1 w-0.5 bg-accent rounded-r" />
                )}
                <Icon className={`w-4 h-4 ${isActive ? 'text-accent-fg' : 'text-neutral-500 dark:text-neutral-400'}`} />
                <span>{cat.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Column 2: Sub-categories */}
      <div className="w-full sm:w-44 bg-neutral-50 dark:bg-surface p-2 flex flex-col gap-0.5 shrink-0 transition-colors">
        <div className="hidden sm:block text-[0.6875rem] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider px-3 py-1 mb-0.5">
          {activeCategory.label}
        </div>
        <div className="flex sm:flex-col gap-0.5 overflow-x-auto sm:overflow-x-visible">
          {activeCategory.subcategories.map((sub) => {
            const isSubActive = isActiveSubcategory(pathname, sub);
            return (
              <Link
                key={sub.id}
                href={sub.href}
                data-ui="settings-nav-item"
                data-active={isSubActive ? 'true' : 'false'}
                className={`relative flex items-center px-3 py-1.5 rounded text-xs transition-colors whitespace-nowrap ${
                  isSubActive
                    ? 'text-accent-fg font-semibold bg-accent-soft dark:text-white dark:bg-elevated'
                    : 'text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-hover dark:hover:text-white'
                }`}
              >
                {isSubActive && (
                  <span data-ui="active-bar" className="absolute left-0 top-1 bottom-1 w-0.5 bg-accent rounded-r" />
                )}
                <span>{sub.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
