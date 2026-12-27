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
  newMessageCount,
  shouldNotifyNewMail,
} from '@/lib/liveSync';
import { notifyNewMail } from '@/lib/notifications/newMailNotifier';
import { applyIncomingFilters, predictIncomingFilters } from '@/lib/mailFilters/incomingFilters';
import { refreshScreenerFromServer } from '@/lib/mailFilters/serverSync';
import { useInboxTabsSync } from '@/hooks/useInboxTabsSync';
import { usePreferencesSync } from '@/hooks/usePreferencesSync';
import { refreshPreferences } from '@/lib/preferences/preferencesSync';
import { useMailFilterSync } from '@/hooks/useMailFilterSync';
import { useToastStore } from '@/stores/useToastStore';
import { isServerFilteringActive } from '@/stores/useServerFilteringStore';

/** Time the server gets to filter a new message before the screener queue is re-read. */
const SCREENER_REFRESH_DELAY_MS = 4000;

export function LiveEmailSyncBridge() {
  const { isAuthenticated, account } = useSession();

  useSyncScheduler();
  usePushSubscriptionSync(isAuthenticated);
  useMailFilterSync(isAuthenticated, account?.id ?? account?.email);
  useInboxTabsSync(isAuthenticated ? account?.id : undefined);
  usePreferencesSync(isAuthenticated ? account?.id : undefined, account?.email);

  useEmailStream({
    onMailboxChange: (data) => {
      if (!isAuthenticated) return;
      const notify = shouldNotifyNewMail(data);
      // Refresh first so the banner's actions and cached preview see the new message.
      const synced = handleMailboxChange(data).catch(() => undefined);
      // Rules, junk lists, sender screener and muted threads; mail they move or silence is not announced.
      // When the server filters (even with no tab open), the browser only predicts the outcome.
      const serverFilters = isServerFilteringActive();
      const filtered = synced.then(() => (serverFilters ? predictIncomingFilters(data) : applyIncomingFilters(data)));
      if (serverFilters && newMessageCount(data) > 0) setTimeout(() => void refreshScreenerFromServer(), SCREENER_REFRESH_DELAY_MS);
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
    onPreferencesChange: (data) => refreshPreferences(data.revision),
    onQuotaUpdate: (data) => {
      if (isAuthenticated) handleQuotaUpdate(data);
    },
    onWarning: (data) => {
      if (data.rule) useToastStore.getState().addToast({ title: `Rule "${data.rule}" failed`, description: data.message, type: 'error' });
      else console.warn('[AirSend Stream Warning]', data.message);
    },
  });

  return null;
}
