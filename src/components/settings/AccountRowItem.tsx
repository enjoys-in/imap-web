'use client';

import React from 'react';
import Link from 'next/link';
import { AlertCircle, Server, SlidersHorizontal } from '@/components/ui/icons';
import type { Account } from '@/types';
import { SETTINGS_BUTTON_CLASS } from '@/components/settings/ui';
import { AccountProviderIcon } from './AccountProviderIcon';

interface AccountRowItemProps {
  account: Account;
  isSignedIn: boolean;
  onManage: (account: Account) => void;
}

export function AccountRowItem({ account, isSignedIn, onManage }: AccountRowItemProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        <AccountProviderIcon type={account.accountType} className="mt-0.5" />
        <div className="min-w-0">
          <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">{account.email}</div>
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            {account.displayName && account.displayName !== account.email ? `${account.displayName} · ` : ''}
            {account.accountType || 'IMAP'}
            {isSignedIn ? ' · Signed in' : ''}
          </div>
          {account.requiresSignIn && (
            <div className="flex items-center gap-1.5 mt-1 text-xs text-[#d13438] dark:text-[#f46a6a]">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>The server rejected the saved credentials. Enter the password again.</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
        <Link
          href="/settings/accounts/general"
          className={
            account.requiresSignIn
              ? 'h-8 px-4 bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-semibold rounded flex items-center gap-1.5'
              : SETTINGS_BUTTON_CLASS
          }
        >
          <Server className="w-3.5 h-3.5" />
          <span>{account.requiresSignIn ? 'Sign in' : 'Server'}</span>
        </Link>
        <button type="button" onClick={() => onManage(account)} className={SETTINGS_BUTTON_CLASS}>
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Manage</span>
        </button>
      </div>
    </div>
  );
}
