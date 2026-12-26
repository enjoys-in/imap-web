'use client';

import { useServerFilteringStore } from '@/stores/useServerFilteringStore';

/**
 * Where rules, junk lists, the screener and muted conversations run for the
 * signed-in account, as a phrase for settings copy ("… run in order {phrase}.").
 */
export function useFilterRunsWhere(): string {
  const status = useServerFilteringStore((s) => s.status);
  if (status?.enabled && status.background) return 'on your AirSend server, even when AirSend is closed';
  if (status?.enabled) return 'on your AirSend server whenever your Inbox syncs';
  return 'while AirSend is open';
}
