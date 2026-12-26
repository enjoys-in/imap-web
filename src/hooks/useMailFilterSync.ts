'use client';

import { useEffect } from 'react';
import { startFilterSync, stopFilterSync } from '@/lib/mailFilters/serverSync';

/**
 * Loads the signed-in account's mail filters from the server and keeps
 * local edits saved there; restarts when the account changes.
 */
export function useMailFilterSync(isAuthenticated: boolean, accountKey: string | undefined): void {
  useEffect(() => {
    if (!isAuthenticated) return;
    void startFilterSync();
    return () => stopFilterSync();
  }, [isAuthenticated, accountKey]);
}
