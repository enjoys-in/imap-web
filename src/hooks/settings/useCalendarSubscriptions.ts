'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createSubscription,
  deleteSubscription,
  listSubscriptions,
  syncSubscription,
  type CalendarSubscription,
  type NewSubscriptionInput,
} from '@/lib/api/handlers/calendarAdmin';
import { useCalendarsStore } from '@/stores/useCalendarsStore';
import { useToastStore } from '@/stores/useToastStore';

const KEY = ['calendarSubscriptions'];

/** External .ics feeds CalDev imports into read-only calendars. */
export function useCalendarSubscriptions() {
  const queryClient = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const reloadCalendars = () => void useCalendarsStore.getState().load({ force: true });
  const fail = (title: string) => (err: unknown) =>
    addToast({ title, description: err instanceof Error ? err.message : undefined, type: 'error' });
  const patchOne = (updated: CalendarSubscription) =>
    queryClient.setQueryData<CalendarSubscription[]>(KEY, (list) =>
      list?.map((s) => (s.id === updated.id ? { ...s, ...updated } : s))
    );

  const query = useQuery({ queryKey: KEY, queryFn: listSubscriptions });

  const add = useMutation({
    mutationFn: (input: NewSubscriptionInput) => createSubscription(input),
    onSuccess: (sub) => {
      void queryClient.invalidateQueries({ queryKey: KEY });
      reloadCalendars();
      addToast({ title: 'Subscribed', description: `${sub.display_name || 'Calendar'} is importing in the background.`, type: 'success' });
    },
    onError: fail('Could not subscribe'),
  });

  const sync = useMutation({
    mutationFn: (id: string) => syncSubscription(id),
    onSuccess: (sub, id) => {
      patchOne({ ...sub, id });
      reloadCalendars();
    },
    onError: (err, id) => {
      void queryClient.invalidateQueries({ queryKey: KEY });
      fail('Sync failed')(err);
      return id;
    },
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteSubscription(id, true),
    onSuccess: (_, id) => {
      queryClient.setQueryData<CalendarSubscription[]>(KEY, (list) => list?.filter((s) => s.id !== id));
      reloadCalendars();
      addToast({ title: 'Subscription removed', type: 'info' });
    },
    onError: fail('Could not remove the subscription'),
  });

  return {
    subscriptions: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error instanceof Error ? query.error.message : null,
    add: add.mutateAsync,
    isAdding: add.isPending,
    sync: sync.mutate,
    syncingId: sync.isPending ? sync.variables : null,
    remove: remove.mutate,
    removingId: remove.isPending ? remove.variables : null,
  };
}
