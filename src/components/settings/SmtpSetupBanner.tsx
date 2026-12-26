'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { SendHorizontal } from '@/components/ui/icons';
import type { Account } from '@/types';
import { EnableSendingForm } from './EnableSendingForm';

interface SmtpSetupBannerProps {
  account: Account;
  /** Called before navigating, e.g. to close a dialog. */
  onNavigate?: () => void;
}

/**
 * Shown for accounts that finished setup in read-only IMAP mode (SMTP skipped
 * or timed out). "Set up sending" opens the SMTP settings in place; once they
 * are saved the account reports `smtpConfigured` and the banner disappears.
 */
export function SmtpSetupBanner({ account, onNavigate }: SmtpSetupBannerProps) {
  if (account.smtpConfigured !== false) return null;
  return <ReadOnlyAccountBanner account={account} onNavigate={onNavigate} />;
}

function ReadOnlyAccountBanner({ account, onNavigate }: SmtpSetupBannerProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="p-3 rounded-lg border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 text-xs space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <SendHorizontal className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-semibold text-amber-950 dark:text-amber-100">Sending is off for {account.email}</p>
            <p className="text-amber-900/80 dark:text-amber-200/80 mt-0.5">
              This account was set up for reading only. Add the outgoing (SMTP) server to send mail from AirSend.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="h-8 px-3.5 rounded bg-amber-700 hover:bg-amber-800 text-white font-semibold flex items-center justify-center shrink-0"
        >
          {open ? 'Hide' : 'Set up sending'}
        </button>
      </div>
      {open && (
        <div className="rounded-md bg-white dark:bg-canvas border border-amber-200 dark:border-amber-900/60 px-3 pb-3">
          <EnableSendingForm account={account} />
          <Link
            href="/settings/accounts/general#smtp"
            onClick={onNavigate}
            className="inline-block mt-2 text-[0.6875rem] text-accent-fg hover:underline"
          >
            All server settings
          </Link>
        </div>
      )}
    </div>
  );
}
