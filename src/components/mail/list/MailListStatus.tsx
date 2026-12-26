'use client';

import React from 'react';
import { AlertTriangle, Inbox, Loader2, RefreshCw, SearchX } from '@/components/ui/icons';
import { useMailStore } from '@/stores';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';
import { cn } from '@/lib/utils';
import { MailListSkeleton } from './MailListSkeleton';

/** Indeterminate bar shown while a folder refreshes over rows already on screen. */
export function MailListProgressBar({ active }: { active: boolean }) {
  return (
    <div className="relative h-0.5 shrink-0 overflow-hidden" aria-hidden={!active}>
      {active && (
        <span className="absolute inset-y-0 left-0 w-1/3 bg-accent animate-[progress_1.4s_ease-in-out_infinite]" />
      )}
    </div>
  );
}

interface EmptyStateProps {
  /** Why the list is empty, which picks the wording. */
  reason: 'folder' | 'search' | 'filter' | 'tab';
  onClear?: () => void;
}

function MailTabEmptyState() {
  const hasMore = useMailStore((s) => s.hasMoreEmails);
  const isLoadingMore = useMailStore((s) => s.isLoadingMore);
  const loadMoreEmails = useMailStore((s) => s.loadMoreEmails);
  const setSplitTab = useInboxWorkflowStore((s) => s.setSplitTab);
  const buttonClass = 'text-[0.6875rem] font-semibold text-accent-fg hover:underline cursor-pointer disabled:opacity-60';
  return (
    <div className="h-56 flex flex-col items-center justify-center gap-2 text-center px-6 text-neutral-500 dark:text-neutral-400">
      <Inbox className="w-8 h-8 text-neutral-300 dark:text-neutral-600" />
      <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">No messages in this tab</p>
      <p className="text-[0.6875rem]">
        {hasMore ? 'None of the messages loaded so far belong here.' : 'Choose which senders go here in Settings > Mail > Inbox tabs.'}
      </p>
      <div className="mt-1 flex items-center gap-3">
        {hasMore && (
          <button type="button" onClick={() => void loadMoreEmails()} disabled={isLoadingMore} className={buttonClass}>
            {isLoadingMore ? 'Loading…' : 'Load older messages'}
          </button>
        )}
        <button type="button" onClick={() => setSplitTab('all')} className={buttonClass}>
          Show all mail
        </button>
      </div>
    </div>
  );
}

export function MailListEmptyState({ reason, onClear }: EmptyStateProps) {
  if (reason === 'tab') return <MailTabEmptyState />;
  const Icon = reason === 'folder' ? Inbox : SearchX;
  const title =
    reason === 'search' ? 'No messages match your search' : reason === 'filter' ? 'Nothing matches this filter' : 'This folder is empty';
  const hint =
    reason === 'search'
      ? 'Try other words, or search all folders.'
      : reason === 'filter'
      ? 'Switch the filter back to All to see every message.'
      : 'New messages will show up here.';
  return (
    <div className="h-56 flex flex-col items-center justify-center gap-2 text-center px-6 text-neutral-500 dark:text-neutral-400">
      <Icon className="w-8 h-8 text-neutral-300 dark:text-neutral-600" />
      <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">{title}</p>
      <p className="text-[0.6875rem]">{hint}</p>
      {onClear && reason !== 'folder' && (
        <button type="button" onClick={onClear} className="mt-1 text-[0.6875rem] font-semibold text-accent-fg hover:underline cursor-pointer">
          {reason === 'search' ? 'Clear search' : 'Show all messages'}
        </button>
      )}
    </div>
  );
}

export function MailListErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="h-56 flex flex-col items-center justify-center gap-2 text-center px-6">
      <AlertTriangle className="w-8 h-8 text-amber-500" />
      <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">Couldn&rsquo;t load messages</p>
      <p className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 max-w-xs break-words">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-1 h-7 px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Retry</span>
      </button>
    </div>
  );
}

interface FooterProps {
  total: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  isWideLayout: boolean;
  onLoadMore: () => void;
}

/** "Load more" with skeleton rows while the next page arrives, or the end-of-list note. */
export function MailListFooter({ total, hasMore, isLoadingMore, isWideLayout, onLoadMore }: FooterProps) {
  if (isLoadingMore) {
    return <MailListSkeleton rows={3} isWideLayout={isWideLayout} className="border-t border-neutral-100 dark:border-neutral-800" />;
  }
  if (hasMore) {
    return (
      <div className="p-3 flex justify-center border-t border-neutral-100 dark:border-neutral-800">
        <button
          type="button"
          onClick={onLoadMore}
          className={cn(
            'px-3.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 hover:bg-neutral-100',
            'dark:bg-neutral-800 dark:hover:bg-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer'
          )}
        >
          Load older messages
        </button>
      </div>
    );
  }
  if (total === 0) return null;
  return (
    <div className="py-3 text-center text-[0.6875rem] text-neutral-400 dark:text-neutral-500">All messages loaded ({total})</div>
  );
}

export function MailListSearchBanner({
  query,
  count,
  isSearching,
  onClear,
}: {
  query: string;
  count: number;
  isSearching: boolean;
  onClear: () => void;
}) {
  return (
    <div className="px-3 py-1.5 bg-accent/10 dark:bg-accent/20 border-b border-accent/40 dark:border-accent/40 flex items-center justify-between text-xs text-blue-900 dark:text-accent-fg">
      <div className="flex items-center gap-1.5 truncate">
        {isSearching && <Loader2 className="w-3.5 h-3.5 animate-spin text-accent-fg dark:text-accent-fg shrink-0" />}
        <span className="truncate">
          Search: <strong className="font-semibold">{query}</strong> ({count})
        </span>
      </div>
      <button onClick={onClear} className="text-accent-fg dark:text-accent-fg hover:text-red-600 text-[0.6875rem] underline shrink-0 cursor-pointer ml-2">
        Clear
      </button>
    </div>
  );
}
