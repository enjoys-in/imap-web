'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getMailDelivery, setMailDelivery, type MailDeliveryMode } from '@/lib/api/handlers/calendarAdmin';
import { useToastStore } from '@/stores/useToastStore';

/** How one calendar sends its invitation and RSVP emails (CalDev mail-delivery). */
export function useMailDelivery(calendarId: string) {
  const queryClient = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const key = ['calendarMailDelivery', calendarId];

  const query = useQuery({ queryKey: key, queryFn: () => getMailDelivery(calendarId), enabled: Boolean(calendarId) });

  const mutation = useMutation({
    mutationFn: (mode: MailDeliveryMode) => setMailDelivery(calendarId, mode),
    onSuccess: (data) => {
      queryClient.setQueryData(key, data);
      addToast({ title: 'Invitation delivery updated', type: 'success' });
    },
    onError: (err) =>
      addToast({ title: 'Could not change delivery', description: err instanceof Error ? err.message : undefined, type: 'error' }),
  });

  return {
    delivery: query.data,
    isLoading: query.isLoading,
    error: query.error instanceof Error ? query.error.message : null,
    setMode: mutation.mutate,
    isSaving: mutation.isPending,
  };
}
