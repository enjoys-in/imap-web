'use client';

import { useEffect } from 'react';
import { startPreferencesSync } from '@/lib/preferences/preferencesSync';

export function usePreferencesSync(accountId: string | undefined, email: string | undefined): void {
  useEffect(() => {
    if (!accountId || !email) return;
    return startPreferencesSync({ accountId, email: email.trim().toLowerCase() });
  }, [accountId, email]);
}
