'use client';

import { createContext, useContext } from 'react';
import { Account } from '@/types';

export interface SessionContextType {
  account: Account | null;
  /** Every signed-in account; index N is /mail/u/N. */
  accounts: Account[];
  /** Index of `account` (the account this tab works in) in `accounts`. */
  activeAccountIndex: number;
  /** Opens another signed-in account (a full page load with its session). */
  switchAccount: (index: number, hashPath?: string) => void;
  /** Signs one account out; signing out the last one signs out of AirSend. */
  signOutAccount: (email: string) => Promise<void>;
  user: any | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  statusText: string;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  clearSession: () => void;
}

export const SessionContext = createContext<SessionContextType>({
  account: null,
  accounts: [],
  activeAccountIndex: 0,
  switchAccount: () => {},
  signOutAccount: async () => {},
  user: null,
  isAuthenticated: false,
  isLoading: true,
  statusText: '',
  refreshSession: async () => {},
  logout: async () => {},
  clearSession: () => {},
});

export function useSession() {
  return useContext(SessionContext);
}
