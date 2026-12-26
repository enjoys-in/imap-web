'use client';

import { useCallback, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { accountsApi } from '@/lib/api';
import { accountsQuery } from '@/hooks/useEmailsQuery';
import { useToastStore } from '@/stores/useToastStore';
import { ROUTES } from '@/constants';
import type { Account } from '@/types';
import {
  activeSessionLost,
  getActiveSessionEmail,
  readSessions,
  SESSION_VAULT_STORAGE_KEY,
} from '@/lib/accounts/sessionVault';
import { ACCOUNT_SESSION_EXPIRED_EVENT, type AccountSessionExpiredDetail } from '@/lib/accounts/sessionExpiry';
import { signOutSession } from '@/lib/accounts/signOut';
import { activeSessionIndex, openAccountMailbox, openWorkingAccount } from '@/lib/accounts/switchAccount';

const routeIndex = (): number | null => {
  const match = window.location.pathname.match(/^\/mail\/u\/(\d+)/);
  return match ? Number(match[1]) : null;
};

const currentHashPath = () => window.location.hash.replace(/^#\/?/, '') || 'inbox';

/**
 * Keeps this tab's account list in step with the session vault: one account
 * expiring, accounts signed in or out in other tabs, and signing one out here.
 */
export function useAccountSessions(options: {
  isAuthenticated: boolean;
  setAccounts: (list: Account[]) => void;
  logout: () => Promise<void>;
}) {
  const { isAuthenticated, setAccounts, logout } = options;
  const queryClient = useQueryClient();

  const reloadAccounts = useCallback(
    async (refresh = false) => {
      const list = await accountsApi.getAccounts({ refresh }).catch(() => null);
      if (!list) return;
      queryClient.setQueryData(accountsQuery.queryKey, list);
      setAccounts(list);
    },
    [queryClient, setAccounts]
  );

  /** Indexes shift when an account before this one leaves: follow ours to its new /mail/u/N. */
  const followActiveIndex = useCallback((): boolean => {
    const route = routeIndex();
    const index = activeSessionIndex();
    if (route === null || route === index) return false;
    openAccountMailbox(index, currentHashPath());
    return true;
  }, []);

  useEffect(() => {
    const onExpired = (event: Event) => {
      const { email } = (event as CustomEvent<AccountSessionExpiredDetail>).detail;
      useToastStore.getState().addToast({
        title: 'Sign in again',
        description: `The session for ${email} has expired. Your other accounts stay signed in.`,
        type: 'warning',
        duration: 6000,
      });
      if (email === getActiveSessionEmail()) {
        if (!openWorkingAccount()) void logout();
      } else {
        void reloadAccounts();
      }
    };
    window.addEventListener(ACCOUNT_SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(ACCOUNT_SESSION_EXPIRED_EVENT, onExpired);
  }, [logout, reloadAccounts]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== SESSION_VAULT_STORAGE_KEY) return;
      // Signing out of everything reaches this tab through CrossTabSyncProvider.
      if (readSessions().length === 0) return;
      if (activeSessionLost()) {
        if (!openWorkingAccount()) window.location.assign(ROUTES.LOGIN);
        return;
      }
      if (!followActiveIndex()) void reloadAccounts();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [isAuthenticated, followActiveIndex, reloadAccounts]);

  const switchAccount = useCallback((index: number, hashPath?: string) => {
    openAccountMailbox(index, hashPath);
  }, []);

  /** Signs one account out; the last one (or the last working one) signs out everything. */
  const signOutAccount = useCallback(
    async (email: string) => {
      const target = email.trim().toLowerCase();
      if (readSessions().filter((s) => s.email !== target).length === 0) return logout();
      const wasActive = target === getActiveSessionEmail();
      await signOutSession(target);
      if (wasActive) {
        if (!openWorkingAccount()) await logout();
        return;
      }
      if (!followActiveIndex()) await reloadAccounts();
    },
    [logout, followActiveIndex, reloadAccounts]
  );

  return { switchAccount, signOutAccount, reloadAccounts };
}
