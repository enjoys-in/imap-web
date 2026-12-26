'use client';

import { useCallback, useState } from 'react';
import { runFiltersOnInbox } from '@/lib/mailFilters/incomingFilters';
import type { FilterSteps } from '@/lib/mailFilters/messageFilters';
import { useToastStore } from '@/stores/useToastStore';

/** "Run now" on the newest Inbox messages, with a busy flag and a result toast. */
export function useRunFiltersNow(steps: FilterSteps, what: string) {
  const [isRunning, setIsRunning] = useState(false);
  const addToast = useToastStore((s) => s.addToast);

  const run = useCallback(async () => {
    setIsRunning(true);
    try {
      const { checked, acted } = await runFiltersOnInbox(steps);
      addToast({
        title: `${what} applied`,
        description: checked
          ? `Checked ${checked} Inbox message${checked === 1 ? '' : 's'}; ${acted} matched. Forwards and replies only go out for new mail.`
          : 'There was nothing in the Inbox to check.',
        type: acted ? 'success' : 'info',
      });
    } catch (err) {
      addToast({
        title: `Could not apply ${what.toLowerCase()}`,
        description: err instanceof Error ? err.message : 'The Inbox could not be loaded.',
        type: 'error',
      });
    } finally {
      setIsRunning(false);
    }
  }, [steps, what, addToast]);

  return { run, isRunning };
}
