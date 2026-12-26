'use client';

import React from 'react';
import { ChevronDown, Check, KeyRound, LogOut } from '@/components/ui/icons';
import { useSession } from '@/components/providers/SessionProvider';
import { accountColorClass } from '@/lib/accounts/unifiedInbox';
import { cn } from '@/lib/utils';
import { ReauthAccountDialog } from './ReauthAccountDialog';

/**
 * Lists every signed-in account. Choosing one switches this tab to that
 * account's session (/mail/u/N); an expired one asks for its password.
 */
export function AccountSwitcher() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [reauthEmail, setReauthEmail] = React.useState<string | null>(null);
  const { accounts, activeAccountIndex, switchAccount, signOutAccount } = useSession();
  const currentAccount = accounts[activeAccountIndex] ?? accounts[0] ?? { displayName: '', email: '' };

  return (
    <div className="relative select-none">
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-3 py-2 rounded-md hover:bg-neutral-200/50 dark:hover:bg-neutral-800 transition-colors text-left"
      >
        <div className="truncate">
          <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
            {currentAccount.displayName}
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">{currentAccount.email}</p>
        </div>
        <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0 ml-1" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg shadow-lg py-1 z-50">
            {accounts.map((account, index) => {
              const isSelected = index === activeAccountIndex;
              const expired = Boolean(account.requiresSignIn);
              return (
                <div key={account.id} className="group flex items-center hover:bg-neutral-100 dark:hover:bg-neutral-800">
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      if (expired) setReauthEmail(account.email);
                      else if (!isSelected) switchAccount(index);
                    }}
                    className={cn(
                      'min-w-0 flex-1 flex items-center gap-2 px-3 py-2 text-left text-xs transition-colors',
                      isSelected && 'text-[#0078d4] font-medium'
                    )}
                  >
                    <span className={cn('w-2 h-2 rounded-full shrink-0', accountColorClass(index))} aria-hidden />
                    <div className="min-w-0 truncate">
                      <p className="font-medium text-neutral-900 dark:text-neutral-100 truncate">{account.displayName}</p>
                      <p className="text-neutral-500 dark:text-neutral-400 truncate">{account.email}</p>
                    </div>
                    {expired && (
                      <span className="ml-auto flex items-center gap-1 shrink-0 text-[11px] text-amber-600 dark:text-amber-400">
                        <KeyRound className="w-3 h-3" />
                        Sign in again
                      </span>
                    )}
                    {isSelected && !expired && <Check className="w-4 h-4 text-[#0078d4] shrink-0 ml-auto" />}
                  </button>
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      void signOutAccount(account.email);
                    }}
                    aria-label={`Sign out of ${account.email}`}
                    title={`Sign out of ${account.email}`}
                    className="p-1.5 mr-1 shrink-0 rounded text-neutral-400 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-neutral-800 dark:hover:text-neutral-100"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
      {reauthEmail && <ReauthAccountDialog email={reauthEmail} onClose={() => setReauthEmail(null)} />}
    </div>
  );
}
