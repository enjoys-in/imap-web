'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getSyncFrequency, putSyncFrequency, type SyncFrequency } from '@/lib/api/handlers/syncFrequency';
import { useToastStore } from '@/stores/useToastStore';

export function useSyncFrequency(accountId: string) {
  const queryClient = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const queryKey = ['syncFrequency', accountId];
  const query = useQuery({ queryKey, queryFn: () => getSyncFrequency(accountId), retry: false });

  const mutation = useMutation({
    mutationFn: (minutes: SyncFrequency) => putSyncFrequency(accountId, minutes),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: ['connectionStatus'] });
      addToast({ title: 'Sync frequency saved', type: 'success' });
    },
    onError: (error) =>
      addToast({ title: 'Could not save the sync frequency', description: error instanceof Error ? error.message : undefined, type: 'error' }),
  });

  return {
    frequency: mutation.isPending ? mutation.variables : query.data,
    isUnavailable: query.isError,
    isSaving: mutation.isPending,
    change: mutation.mutate,
  };
}
