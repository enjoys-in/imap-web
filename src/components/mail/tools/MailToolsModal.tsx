'use client';

import React, { useEffect } from 'react';
import { AlarmClock, BellOff, Hourglass, Newspaper, UserRoundSearch, X } from '@/components/ui/icons';
import { useMailToolsStore, type MailToolView } from '@/stores/useMailToolsStore';
import { useSnoozeStore } from '@/stores/useSnoozeStore';
import { selectWaiting, useFollowUpStore } from '@/stores/useFollowUpStore';
import { useMutedThreadsStore } from '@/stores/useMutedThreadsStore';
import { cn } from '@/lib/utils';
import { SnoozedView } from './SnoozedView';
import { WaitingOnView } from './WaitingOnView';
import { NewslettersView } from './NewslettersView';
import { MutedView } from './MutedView';
import { ScreenerView } from './ScreenerView';
import { useSenderScreenerStore } from '@/stores/useSenderScreenerStore';

type Tab = MailToolView;

const TABS: readonly { view: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { view: 'snoozed', label: 'Snoozed', icon: AlarmClock },
  { view: 'waiting', label: 'Waiting on', icon: Hourglass },
  { view: 'newsletters', label: 'Newsletters', icon: Newspaper },
  { view: 'muted', label: 'Muted', icon: BellOff },
  { view: 'screener', label: 'Screener', icon: UserRoundSearch },
];

const VIEWS: Record<Tab, React.ComponentType> = {
  snoozed: SnoozedView,
  waiting: WaitingOnView,
  newsletters: NewslettersView,
  muted: MutedView,
  screener: ScreenerView,
};

/** Counts shown on the tabs and in the sidebar. */
export function useMailToolCounts(): Record<Tab, number> {
  const snoozed = useSnoozeStore((s) => s.items.length);
  const waiting = useFollowUpStore((s) => selectWaiting(s.items).length);
  const muted = useMutedThreadsStore((s) => s.threads.length);
  const screener = useSenderScreenerStore((s) => (s.enabled ? s.queue.length : 0));
  return { snoozed, waiting, newsletters: 0, muted, screener };
}

export function MailToolsModal() {
  const view = useMailToolsStore((s) => s.view);
  const open = useMailToolsStore((s) => s.open);
  const close = useMailToolsStore((s) => s.close);
  const counts = useMailToolCounts();

  useEffect(() => {
    if (!view) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, close]);

  if (!view) return null;
  const Active = VIEWS[view];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 text-xs" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[80vh] flex flex-col bg-white dark:bg-[#202020] border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-2xl overflow-hidden"
      >
        <div className="px-3 py-2.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto" role="tablist">
            {TABS.map(({ view: tab, label, icon: Icon }) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={view === tab}
                onClick={() => open(tab)}
                className={cn(
                  'px-2.5 py-1 rounded-md font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap',
                  view === tab ? 'bg-[#0078d4] text-white' : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
                {counts[tab] > 0 && <span className="text-[10px] opacity-80">{counts[tab]}</span>}
              </button>
            ))}
          </div>
          <button type="button" onClick={close} aria-label="Close" className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <Active />
        </div>
      </div>
    </div>
  );
}
