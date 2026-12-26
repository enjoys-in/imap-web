'use client';

import React from 'react';
import Link from 'next/link';
import { SendHorizontal } from '@/components/ui/icons';
import type { Account } from '@/types';

interface SmtpSetupBannerProps {
  account: Account;
  /** Called before navigating, e.g. to close a dialog. */
  onNavigate?: () => void;
}

/**
 * Shown for accounts that finished setup in read-only IMAP mode (SMTP skipped
 * or timed out). Sending is turned on from the server page, which verifies SMTP.
 */
export function SmtpSetupBanner({ account, onNavigate }: SmtpSetupBannerProps) {
  if (account.smtpConfigured !== false) return null;
  return (
    <div className="p-3 rounded-lg border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
      <div className="flex items-start gap-2.5">
        <SendHorizontal className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
        <div>
          <p className="font-semibold text-amber-950 dark:text-amber-100">Sending is off for {account.email}</p>
          <p className="text-amber-900/80 dark:text-amber-200/80 mt-0.5">
            This account was set up for reading only. Add the outgoing (SMTP) server to send mail from AirSend.
          </p>
        </div>
      </div>
      <Link
        href="/settings/accounts/general#smtp"
        onClick={onNavigate}
        className="h-8 px-3.5 rounded bg-amber-600 hover:bg-amber-700 text-white font-semibold flex items-center justify-center shrink-0"
      >
        Set up sending
      </Link>
    </div>
  );
}
