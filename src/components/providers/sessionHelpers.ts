import type { QueryClient } from '@tanstack/react-query';
import { STORAGE_KEYS } from '@/constants';
import { getActiveSessionEmail } from '@/lib/accounts/sessionVault';
import { useFolderStore } from '@/stores/useFolderStore';
import { useMailStore } from '@/stores/useMailStore';
import type { Account } from '@/types';

/** Position of the account this tab works in (its session, matched by address). */
export function activeIndexIn(list: Account[]): number {
  const email = getActiveSessionEmail();
  return Math.max(0, list.findIndex((a) => a.email?.trim().toLowerCase() === email));
}

/** True when this tab signed out on purpose (so /login should not try /me). */
export function wasSignedOut(): boolean {
  return typeof window !== 'undefined' && sessionStorage.getItem(STORAGE_KEYS.LOGGED_OUT) === 'true';
}

export function setSignedOut(value: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (value) sessionStorage.setItem(STORAGE_KEYS.LOGGED_OUT, 'true');
    else sessionStorage.removeItem(STORAGE_KEYS.LOGGED_OUT);
  } catch {}
}

/** Drops every cached query and the mail workspace after signing out. */
export function resetLocalSessionState(queryClient: QueryClient): void {
  queryClient.clear();
  useFolderStore.getState().reset();
  useMailStore.setState({
    localEmails: [],
    selectedAccountId: '',
    selectedFolderId: '',
    selectedMailId: null,
    selectedIds: [],
    searchQuery: '',
    serverSearchResults: null,
    lastSnapshot: null,
  });
}
