'use client';

import { useSession } from '@/components/providers/SessionProvider';
import { useEmailStream } from '@/hooks/useEmailStream';
import { usePushSubscriptionSync } from '@/hooks/usePushSubscriptionSync';
import { useSyncScheduler } from '@/hooks/useSyncManager';
import {
  handleMailboxChange,
  handleMailboxExpunge,
  handleMessageFlags,
  handleQuotaUpdate,
  shouldNotifyNewMail,
} from '@/lib/liveSync';
import { notifyNewMail } from '@/lib/notifications/newMailNotifier';
import { applyIncomingFilters } from '@/lib/mailFilters/incomingFilters';

export function LiveEmailSyncBridge() {
  const { isAuthenticated, account } = useSession();

  useSyncScheduler();
  usePushSubscriptionSync(isAuthenticated);

  useEmailStream({
    onMailboxChange: (data) => {
      if (!isAuthenticated) return;
      const notify = shouldNotifyNewMail(data);
      // Refresh first so the banner's actions and cached preview see the new message.
      const synced = handleMailboxChange(data).catch(() => undefined);
      // Rules, junk lists, sender screener and muted threads; mail they move or silence is not announced.
      const filtered = synced.then(() => applyIncomingFilters(data));
      if (!notify) return;
      const identity = account?.email ? { email: account.email, name: account.displayName } : null;
      void filtered
        .then((result) => (result.allHandled ? undefined : notifyNewMail(data, identity)))
        .catch(() => undefined);
    },
    onMailboxExpunge: (data) => {
      if (isAuthenticated) handleMailboxExpunge(data);
    },
    onMessageFlags: (data) => {
      if (isAuthenticated) handleMessageFlags(data);
    },
    onQuotaUpdate: (data) => {
      if (isAuthenticated) handleQuotaUpdate(data);
    },
    onWarning: (data) => {
      console.warn('[AirSend Stream Warning]', data.message);
    },
  });

  return null;
}
