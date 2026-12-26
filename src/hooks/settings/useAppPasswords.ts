'use client';

import { useQuery } from '@tanstack/react-query';
import { listAppPasswords } from '@/lib/api/handlers/calendarAdmin';

const KEY = ['calendarAppPasswords'];

export function useAppPasswords() {
  const query = useQuery({ queryKey: KEY, queryFn: listAppPasswords });

  return {
    passwords: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error instanceof Error ? query.error.message : null,
  };
}
