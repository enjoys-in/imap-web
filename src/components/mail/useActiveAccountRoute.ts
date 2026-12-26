'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { Account } from '@/types';
import { getAccountMailPath } from '@/lib/accountRouter';
import { getActiveSessionEmail } from '@/lib/accounts/sessionVault';

const hashPath = () => window.location.hash.replace(/^#\/?/, '') || 'inbox';

/**
 * Keeps /mail/u/N pointing at the account whose session this tab uses.
 *
 * The session is chosen at page load (a typed or reloaded /mail/u/N picks
 * account N) and changes only through `switchAccount`, which reloads. Links
 * that lead to a fixed index by client-side navigation (`/mail`, the rail,
 * the command palette all go to /mail/u/0) are rewritten to the active
 * account's index instead of silently showing another account's URL.
 */
export function useActiveAccountRoute(userIndex: number, accounts: Account[]): void {
  const router = useRouter();

  useEffect(() => {
    if (accounts.length === 0) return;
    const activeEmail = getActiveSessionEmail();
    if (!activeEmail) return; // no session vault (cookie-only session): one account, nothing to match
    const activeIndex = accounts.findIndex((a) => a.email?.trim().toLowerCase() === activeEmail);
    if (activeIndex < 0) return;

    if (userIndex === activeIndex) return;
    const [folder, mailId] = hashPath().split('/');
    router.replace(getAccountMailPath(activeIndex, folder, mailId || null));
  }, [userIndex, accounts, router]);
}
