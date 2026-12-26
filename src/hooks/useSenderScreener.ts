'use client';

import { useCallback } from 'react';
import { useSenderScreenerStore, type ScreenedSender } from '@/stores/useSenderScreenerStore';
import { useToastStore } from '@/stores/useToastStore';
import {
  allowScreenedSender,
  blockScreenedSender,
  routeScreenedSenderToNewsletters,
} from '@/lib/mailFilters/screenerActions';

export interface SenderScreener {
  enabled: boolean;
  setEnabled: (enabled: boolean) => void;
  /** Senders waiting for a decision, newest first. */
  queue: ScreenedSender[];
  allow: (address: string) => void;
  routeToNewsletters: (address: string) => void;
  block: (address: string) => Promise<void>;
}

/** First-time sender screener: the queue and the three decisions, with feedback toasts. */
export function useSenderScreener(): SenderScreener {
  const enabled = useSenderScreenerStore((s) => s.enabled);
  const setEnabled = useSenderScreenerStore((s) => s.setEnabled);
  const queue = useSenderScreenerStore((s) => s.queue);
  const addToast = useToastStore((s) => s.addToast);

  const allow = useCallback(
    (address: string) => {
      allowScreenedSender(address);
      addToast({ title: 'Sender allowed', description: `${address} will land in Primary.`, type: 'success' });
    },
    [addToast]
  );

  const routeToNewsletters = useCallback(
    (address: string) => {
      routeScreenedSenderToNewsletters(address);
      addToast({ title: 'Sent to Newsletters', description: `Mail from ${address} is filed under Newsletters.`, type: 'info' });
    },
    [addToast]
  );

  const block = useCallback(
    async (address: string) => {
      const moved = await blockScreenedSender(address);
      addToast({
        title: 'Sender blocked',
        description: `${address} was added to Blocked senders${moved ? ` and ${moved} message(s) moved` : ''}.`,
        type: 'warning',
      });
    },
    [addToast]
  );

  return { enabled, setEnabled, queue, allow, routeToNewsletters, block };
}
