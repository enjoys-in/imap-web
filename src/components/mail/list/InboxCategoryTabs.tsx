'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, Settings2 } from '@/components/ui/icons';
import { BUILT_IN_TABS } from '@/lib/inboxTabs';
import { cn } from '@/lib/utils';
import { useInboxWorkflowStore, type SplitInboxTab } from '@/stores/useInboxWorkflowStore';

interface CategoryTab {
  id: SplitInboxTab;
  label: string;
}

const TAB_CLASS = 'px-2 py-0.5 rounded font-medium shrink-0 whitespace-nowrap border-b-2';
const TAB_GAP = 4;

function countThatFit(widths: number[], available: number, moreWidth: number): number {
  const total = widths.reduce((sum, width) => sum + width + TAB_GAP, 0);
  if (total <= available) return widths.length;
  let used = moreWidth;
  let count = 0;
  for (const width of widths) {
    used += width + TAB_GAP;
    if (used > available) break;
    count += 1;
  }
  return Math.max(1, count);
}

function splitTabs(tabs: CategoryTab[], count: number, activeId: SplitInboxTab): [CategoryTab[], CategoryTab[]] {
  const activeIndex = tabs.findIndex((tab) => tab.id === activeId);
  if (activeIndex < count) return [tabs.slice(0, count), tabs.slice(count)];
  const active = tabs[activeIndex];
  const shown = [...tabs.slice(0, count - 1), active];
  return [shown, tabs.filter((tab) => !shown.includes(tab))];
}

export function InboxCategoryTabs() {
  const splitTab = useInboxWorkflowStore((s) => s.splitTab);
  const setSplitTab = useInboxWorkflowStore((s) => s.setSplitTab);
  const customTabs = useInboxWorkflowStore((s) => s.customTabs);
  const tabs = useMemo<CategoryTab[]>(
    () => [{ id: 'all', label: 'All Mail' }, ...BUILT_IN_TABS, ...customTabs],
    [customTabs]
  );

  const rowRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [fitting, setFitting] = useState(tabs.length);
  const [isOpen, setIsOpen] = useState(false);

  useLayoutEffect(() => {
    const row = rowRef.current;
    const measure = measureRef.current;
    if (!row || !measure) return;
    const update = () => {
      const widths = Array.from(measure.children, (child) => (child as HTMLElement).offsetWidth);
      const moreWidth = widths.pop() ?? 0;
      const activeIndex = tabs.findIndex((tab) => tab.id === splitTab);
      let count = countThatFit(widths, row.clientWidth, moreWidth);
      if (activeIndex >= count) {
        const besideActive = row.clientWidth - widths[activeIndex] - TAB_GAP;
        count = Math.min(count, countThatFit([...widths, Infinity], besideActive, moreWidth) + 1);
      }
      setFitting(count);
    };
    const observer = new ResizeObserver(update);
    observer.observe(row);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [tabs, splitTab]);

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const [shown, hidden] = splitTabs(tabs, fitting, splitTab);

  return (
    <div className="relative px-3 pb-1.5 pt-1.5 flex items-center gap-1 text-[0.6875rem] border-t border-neutral-100 dark:border-neutral-800/70">
      <div className="absolute inset-x-0 top-0 h-0 overflow-hidden invisible" aria-hidden>
        <div ref={measureRef} className="flex w-max gap-1">
          {tabs.map((tab) => (
            <span key={tab.id} className={cn(TAB_CLASS, 'font-semibold')}>
              {tab.label}
            </span>
          ))}
          <span className={cn(TAB_CLASS, 'flex items-center gap-0.5')}>
            More
            <ChevronDown className="w-3 h-3" />
          </span>
        </div>
      </div>

      <div ref={rowRef} data-ui="inbox-tabs" className="flex-1 min-w-0 flex items-center gap-1">
        {shown.map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={splitTab === tab.id}
            onClick={() => setSplitTab(tab.id)}
            className={cn(
              TAB_CLASS,
              'transition-colors cursor-pointer',
              splitTab === tab.id
                ? 'text-accent-fg border-accent font-semibold'
                : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
            )}
          >
            {tab.label}
          </button>
        ))}
        {hidden.length > 0 && (
          <div ref={menuRef} className="relative shrink-0">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={isOpen}
              onClick={() => setIsOpen((open) => !open)}
              className={cn(
                TAB_CLASS,
                'border-transparent flex items-center gap-0.5 transition-colors cursor-pointer text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200',
                isOpen && 'bg-neutral-200/60 dark:bg-hover'
              )}
            >
              More
              <ChevronDown className="w-3 h-3" />
            </button>
            {isOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-1 w-44 max-h-72 overflow-y-auto py-1 rounded-lg shadow-xl border border-line bg-elevated text-fg text-xs z-50 animate-in fade-in zoom-in-95 duration-100"
              >
                {hidden.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setSplitTab(tab.id);
                      setIsOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-1.5 text-left hover:bg-hover transition-colors cursor-pointer"
                  >
                    <span className="truncate">{tab.label}</span>
                    {splitTab === tab.id && <Check className="w-3.5 h-3.5 text-accent-fg" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <Link
        href="/settings/mail/inbox-tabs"
        title="Manage inbox tabs"
        aria-label="Manage inbox tabs"
        className="p-1 rounded shrink-0 text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
      >
        <Settings2 className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}
