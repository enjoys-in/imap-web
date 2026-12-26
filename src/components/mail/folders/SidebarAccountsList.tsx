'use client';

import React, { useState } from 'react';
import { ChevronRight, KeyRound, LogOut } from '@/components/ui/icons';
import { useSession } from '@/components/providers/SessionProvider';
import { accountColorClass } from '@/lib/accounts/unifiedInbox';
import { Account } from '@/types';
import { cn } from '@/lib/utils';
import { ReauthAccountDialog } from './ReauthAccountDialog';

interface SidebarAccountsListProps {
  accounts?: Account[];
  otherAccounts: Account[];
}

/**
 * The other signed-in accounts. Opening one switches this tab to its session
 * (/mail/u/N); an account whose session expired asks for its password instead.
 */
export function SidebarAccountsList({ accounts, otherAccounts }: SidebarAccountsListProps) {
  const { switchAccount, signOutAccount } = useSession();
  const [reauthEmail, setReauthEmail] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState<string | null>(null);
  if (otherAccounts.length === 0) return null;

  const handleSignOut = async (acc: Account) => {
    setSigningOut(acc.email);
    try {
      await signOutAccount(acc.email);
    } finally {
      setSigningOut(null);
    }
  };

  return (
    <div className="space-y-1 pt-2 border-t border-neutral-200 dark:border-neutral-800/80">
      {otherAccounts.map((acc) => {
        const accIdx = Math.max(0, accounts?.findIndex((a) => a.id === acc.id) ?? 0);
        const expired = Boolean(acc.requiresSignIn);
        return (
          <div key={acc.id} className="group flex items-center rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800">
            <button
              type="button"
              onClick={() => (expired ? setReauthEmail(acc.email) : switchAccount(accIdx))}
              title={expired ? `Sign in to ${acc.email} again` : `Switch to ${acc.email}`}
              className="min-w-0 flex-1 flex items-center gap-1.5 px-2 py-1.5 text-left text-xs text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <span className={cn('w-2 h-2 rounded-full shrink-0', accountColorClass(accIdx))} aria-hidden />
              <span className="truncate">{acc.email}</span>
              {expired && (
                <span className="ml-auto flex items-center gap-1 shrink-0 text-[11px] text-amber-600 dark:text-amber-400">
                  <KeyRound className="w-3 h-3" />
                  Sign in again
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut(acc)}
              disabled={signingOut === acc.email}
              aria-label={`Sign out of ${acc.email}`}
              title={`Sign out of ${acc.email}`}
              className="p-1.5 mr-0.5 shrink-0 rounded text-neutral-400 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-neutral-800 dark:hover:text-neutral-100 disabled:opacity-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
      {reauthEmail && <ReauthAccountDialog email={reauthEmail} onClose={() => setReauthEmail(null)} />}
    </div>
  );
}
