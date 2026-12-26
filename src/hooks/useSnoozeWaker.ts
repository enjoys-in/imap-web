'use client';

import { useEffect } from 'react';
import { useSnoozeStore } from '@/stores/useSnoozeStore';
import { unsnoozeMessage } from '@/lib/snoozeActions';

const CHECK_EVERY_MS = 30_000;

/** Brings snoozed messages back when they're due; checks on a timer and when the tab regains focus. */
export function useSnoozeWaker(): void {
  useEffect(() => {
    let running = false;
    const wakeDue = async () => {
      if (running) return;
      running = true;
      try {
        const now = Date.now();
        const due = useSnoozeStore.getState().items.filter((i) => new Date(i.until).getTime() <= now);
        for (const [index, item] of due.entries()) {
          // One toast for a batch, not one per message.
          await unsnoozeMessage(item, index > 0);
        }
      } finally {
        running = false;
      }
    };

    void wakeDue();
    const timer = window.setInterval(wakeDue, CHECK_EVERY_MS);
    const onVisible = () => document.visibilityState === 'visible' && void wakeDue();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
}
