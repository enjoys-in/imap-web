'use client';

import { useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { accountsApi } from '@/lib/api';
import { useFolderStore } from '@/stores/useFolderStore';
import { useToastStore } from '@/stores/useToastStore';

/** Live IMAP connection state plus a "sync everything now" action for one account. */
export function useAccountSync(accountId: string) {
  const queryClient = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  const { data: connection, isLoading: isCheckingConnection, isError: isConnectionUnknown, refetch: refetchConnection } = useQuery({
    queryKey: ['connectionStatus', accountId],
    queryFn: () => accountsApi.getConnectionStatus(accountId),
    refetchInterval: 30000,
  });

  const syncNow = useCallback(async () => {
    setIsSyncing(true);
    const res = await accountsApi.syncAccount(accountId);
    setIsSyncing(false);
    if (!res.synced) {
      addToast({ title: 'Sync failed', description: 'The mail server could not be reached.', type: 'error' });
      return;
    }
    setLastSyncedAt(res.timestamp);
    await Promise.all([
      useFolderStore.getState().syncFolders(accountId),
      queryClient.invalidateQueries({ queryKey: ['quota'] }),
      refetchConnection(),
    ]);
    addToast({ title: 'Mailbox synced', description: 'Folders and counts are up to date.', type: 'success' });
  }, [accountId, addToast, queryClient, refetchConnection]);

  return { connection, isCheckingConnection, isConnectionUnknown, isSyncing, lastSyncedAt, syncNow };
}
