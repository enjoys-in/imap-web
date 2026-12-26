'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createAppPassword, listAppPasswords, revokeAppPassword, type AppPassword } from '@/lib/api/handlers/calendarAdmin';
import { useToastStore } from '@/stores/useToastStore';

const KEY = ['calendarAppPasswords'];

/** CalDAV / CardDAV app passwords. A new password is kept in memory only until dismissed. */
export function useAppPasswords() {
  const queryClient = useQueryClient();
  const addToast = useToastStore((s) => s.addToast);
  const [created, setCreated] = useState<AppPassword | null>(null);

  const query = useQuery({ queryKey: KEY, queryFn: listAppPasswords });
  const fail = (title: string) => (err: unknown) =>
    addToast({ title, description: err instanceof Error ? err.message : undefined, type: 'error' });

  const create = useMutation({
    mutationFn: (label: string) => createAppPassword(label),
    onSuccess: (pw) => {
      setCreated(pw);
      void queryClient.invalidateQueries({ queryKey: KEY });
    },
    onError: fail('Could not create the app password'),
  });

  const revoke = useMutation({
    mutationFn: (id: string) => revokeAppPassword(id),
    onSuccess: (_, id) => {
      queryClient.setQueryData<AppPassword[]>(KEY, (list) => list?.filter((p) => p.id !== id));
      addToast({ title: 'App password revoked', description: 'Apps using it are signed out.', type: 'info' });
    },
    onError: fail('Could not revoke the app password'),
  });

  return {
    passwords: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error instanceof Error ? query.error.message : null,
    create: create.mutate,
    isCreating: create.isPending,
    created,
    dismissCreated: () => setCreated(null),
    revoke: revoke.mutate,
    revokingId: revoke.isPending ? revoke.variables : null,
  };
}
