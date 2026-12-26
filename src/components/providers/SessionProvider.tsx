'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useEventListener } from '@enjoys/react-api/events';
import { AirSendSplashScreen } from '@/components/layout/AirSendSplashScreen';
import { accountsApi, clearAuthToken, getAuthToken } from '@/lib/api';
import { accountsQuery } from '@/hooks/useEmailsQuery';
import { ingestSessionPayload } from '@/lib/ingestSession';
import { emptyTrashBeforeLogout } from '@/lib/logoutCleanup';
import { Account } from '@/types';
import { ROUTES, APP_EVENTS, type AppEventMap, isLoginPath } from '@/constants';
import { broadcastCrossTab, CROSSTAB_EVENTS } from '@/lib/broadcast/crossTabChannel';
import { recoverFromExpiredSession } from '@/lib/accounts/switchAccount';
import { SessionContext, SessionContextType, useSession } from './sessionContext';
import { useAccountSessions } from './useAccountSessions';
import { activeIndexIn, resetLocalSessionState, setSignedOut, wasSignedOut } from './sessionHelpers';

export { useSession };

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const isLoginPage = isLoginPath(pathname);

  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [user, setUser] = useState<any | null>(null);
  const [statusText, setStatusText] = useState('Verifying session...');

  const sessionLoadedRef = useRef(false);

  const loadSession = useCallback(
    async (options: { force?: boolean; onProfile?: () => void } = {}) => {
      const profile = await accountsApi.getProfile({ force: options.force });
      if (!(profile && (profile.email || profile.mid))) {
        throw new Error('Not authenticated');
      }
      options.onProfile?.();
      const list = await queryClient.fetchQuery({
        ...accountsQuery,
        queryFn: () =>
          accountsApi.getAccounts({ refresh: options.force, forEmail: profile.email }),
        staleTime: options.force ? 0 : accountsQuery.staleTime,
      });
      await ingestSessionPayload(profile, { queryClient, accountId: list[activeIndexIn(list)]?.id });
      return { profile, list };
    },
    [queryClient]
  );

  const applySession = useCallback((profile: any, list: Account[]) => {
    sessionLoadedRef.current = true;
    setUser(profile.user || profile);
    setAccounts(list);
    setAccount(list[activeIndexIn(list)] || null);
    setIsAuthenticated(true);
  }, []);

  const clearSession = useCallback(() => {
    sessionLoadedRef.current = false;
    setUser(null);
    setAccount(null);
    setAccounts([]);
    setIsAuthenticated(false);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      setSignedOut(false);
      setStatusText('Validating connection...');
      const { profile, list } = await loadSession({ force: true });
      applySession(profile, list);

      if (isLoginPage) {
        broadcastCrossTab(CROSSTAB_EVENTS.SESSION_RESTORED);
        router.replace(ROUTES.INBOX);
      }
    } catch {
      clearSession();
      if (!isLoginPage) {
        router.replace(ROUTES.LOGIN);
      }
    } finally {
      setIsLoading(false);
    }
  }, [isLoginPage, router, loadSession, applySession, clearSession]);

  // If user is already authenticated and visits /login, redirect immediately to inbox
  useEffect(() => {
    if (isAuthenticated && isLoginPage) {
      router.replace(ROUTES.INBOX);
    }
  }, [isAuthenticated, isLoginPage, router]);

  // Listen for unauthorized 401 events via @enjoys/react-api custom event listener hook
  useEventListener<AppEventMap, typeof APP_EVENTS.UNAUTHORIZED>(
    APP_EVENTS.UNAUTHORIZED,
    () => {
      broadcastCrossTab(CROSSTAB_EVENTS.UNAUTHORIZED);
      clearAuthToken();
      clearSession();
      if (!isLoginPage) {
        router.replace(ROUTES.LOGIN);
      }
    }
  );

  useEffect(() => {
    let isMounted = true;

    async function init() {
      // If already loaded and authenticated, handle route guarding
      if (sessionLoadedRef.current) {
        if (isLoginPage && isAuthenticated) {
          router.replace(ROUTES.INBOX);
        }
        setIsLoading(false);
        return;
      }

      // If user is on the login page: check if they are already logged in
      if (isLoginPage) {
        // Only skip if explicitly logged out and no token exists in cookies or localStorage
        if (wasSignedOut() && !getAuthToken()) {
          setIsLoading(false);
          setIsAuthenticated(false);
          return;
        }

        try {
          setIsLoading(true);
          setStatusText('Verifying session...');
          setSignedOut(false);
          const { profile, list } = await loadSession({ force: true });
          if (isMounted) {
            applySession(profile, list);
            broadcastCrossTab(CROSSTAB_EVENTS.SESSION_RESTORED);
            router.replace(ROUTES.INBOX);
          }
        } catch {
          // me 401 or invalid session: clear the token cookie and storage, show login
          if (isMounted) {
            clearAuthToken();
            clearSession();
            setIsLoading(false);
          }
        }
        return;
      }

      // User is on a protected route: authenticate or fall back to /login
      try {
        setStatusText('Fetching user session...');
        const { profile, list } = await loadSession({
          onProfile: () => {
            if (isMounted) setStatusText('Synchronizing mailbox folders...');
          },
        });
        if (isMounted) {
          applySession(profile, list);
        }
      } catch {
        // This account's session failed: open another signed-in account if one still works.
        if (isMounted && recoverFromExpiredSession()) return;
        // Not authenticated: clear token and redirect to login
        if (isMounted) {
          clearAuthToken();
          clearSession();
          router.replace(ROUTES.LOGIN);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    init();

    return () => {
      isMounted = false;
    };
  }, [isLoginPage, router, loadSession, applySession, clearSession, isAuthenticated]);

  const logout = useCallback(async () => {
    try {
      await emptyTrashBeforeLogout();
      await accountsApi.logout();
    } finally {
      broadcastCrossTab(CROSSTAB_EVENTS.LOGOUT);
      clearAuthToken();
      setSignedOut(true);
      resetLocalSessionState(queryClient);
      clearSession();
      router.replace(ROUTES.LOGIN);
    }
  }, [router, queryClient, clearSession]);

  const { switchAccount, signOutAccount } = useAccountSessions({
    isAuthenticated,
    setAccounts: useCallback((list: Account[]) => {
      setAccounts(list);
      setAccount(list[activeIndexIn(list)] || null);
    }, []),
    logout,
  });

  const value = useMemo<SessionContextType>(
    () => ({
      account,
      accounts,
      activeAccountIndex: Math.max(0, accounts.findIndex((a) => a.id === account?.id)),
      switchAccount,
      signOutAccount,
      user,
      isAuthenticated,
      isLoading,
      statusText,
      refreshSession,
      logout,
      clearSession,
    }),
    [account, accounts, user, isAuthenticated, isLoading, statusText, refreshSession, logout, clearSession,
      switchAccount, signOutAccount]
  );

  const overlay = isLoading
    ? statusText
    : isAuthenticated && isLoginPage
      ? 'Redirecting to your mailbox...'
      : !isAuthenticated && !isLoginPage
        ? 'Redirecting to sign in...'
        : null;

  return (
    <SessionContext.Provider value={value}>
      {children}
      {overlay !== null && (
        <div className="fixed inset-0 z-50">
          <AirSendSplashScreen statusMessage={overlay} />
        </div>
      )}
    </SessionContext.Provider>
  );
}
