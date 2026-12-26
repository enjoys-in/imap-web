'use client';

import React, { useState } from 'react';
import { AlertTriangle, KeyRound, RotateCw } from '@/components/ui/icons';
import type { AccountInbox } from '@/stores/useUnifiedInboxStore';
import { accountColorClass } from '@/lib/accounts/unifiedInbox';
import { ReauthAccountDialog } from '../folders/ReauthAccountDialog';
import { cn } from '@/lib/utils';

interface UnifiedInboxStatusProps {
  accounts: AccountInbox[];
  onRetry: (email: string) => void;
}

/** One line per account that failed or needs a new sign-in; the rest of the view keeps working. */
export function UnifiedInboxStatus({ accounts, onRetry }: UnifiedInboxStatusProps) {
  const [reauthEmail, setReauthEmail] = useState<string | null>(null);
  const problems = accounts.filter((a) => a.status === 'error' || a.status === 'signin');
  if (problems.length === 0) return null;

  return (
    <div className="border-b border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-200 dark:divide-neutral-800">
      {problems.map((account) => (
        <div
          key={account.email}
          role="alert"
          className="flex items-center gap-2 px-3 py-2 text-xs bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200"
        >
          <span className={cn('w-2 h-2 rounded-full shrink-0', accountColorClass(account.index))} aria-hidden />
          {account.status === 'signin' ? (
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="min-w-0 flex-1 truncate">
            <span className="font-medium">{account.email}</span>
            {account.status === 'signin' ? ': sign in again to see this inbox.' : `: ${account.error}`}
          </span>
          {account.status === 'signin' ? (
            <button
              type="button"
              onClick={() => setReauthEmail(account.email)}
              className="shrink-0 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer"
            >
              Sign in
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onRetry(account.email)}
              className="shrink-0 flex items-center gap-1 px-2 py-0.5 rounded border border-amber-300 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer"
            >
              <RotateCw className="w-3 h-3" />
              Retry
            </button>
          )}
        </div>
      ))}
      {reauthEmail && <ReauthAccountDialog email={reauthEmail} onClose={() => setReauthEmail(null)} />}
    </div>
  );
}
