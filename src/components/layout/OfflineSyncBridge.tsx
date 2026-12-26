'use client';

import { useSession } from '@/components/providers/SessionProvider';
import { useBackgroundSync } from '@/hooks/useBackgroundSync';
import { useOfflineMaintenance } from '@/hooks/useOfflineMaintenance';

/** Applies Settings → Offline: cache retention, the offline service worker and background sync. */
export function OfflineSyncBridge() {
  const { isAuthenticated } = useSession();
  useOfflineMaintenance(isAuthenticated);
  useBackgroundSync(isAuthenticated);
  return null;
}
