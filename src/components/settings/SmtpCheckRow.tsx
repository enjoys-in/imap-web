'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from '@/components/ui/icons';
import type { SmtpTestState } from '@/hooks/settings/useAccountServer';

interface SmtpCheckRowProps {
  test: SmtpTestState;
  onTest: () => void;
  /** Shown as a primary button when sending is off. */
  onEnable?: () => void;
  enabling?: boolean;
  /** Error from saving, shown instead of the test result. */
  saveError?: string | null;
}

const BUTTON = 'h-7 px-3 rounded text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed';

/** "Test SMTP" (and optionally "Enable sending") with the outcome of the last check. */
export function SmtpCheckRow({ test, onTest, onEnable, enabling = false, saveError }: SmtpCheckRowProps) {
  const busy = test.status === 'testing' || enabling;
  const failure = saveError || (test.status === 'failed' ? test.message : null);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onTest}
          disabled={busy}
          className={`${BUTTON} border border-neutral-300 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-hover`}
        >
          {test.status === 'testing' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Test SMTP
        </button>
        {onEnable && (
          <button
            type="button"
            onClick={onEnable}
            disabled={busy}
            className={`${BUTTON} bg-accent hover:bg-accent-hover text-white`}
          >
            {enabling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Enable sending
          </button>
        )}
      </div>
      {failure ? (
        <p role="alert" className="flex items-start gap-1.5 text-[0.6875rem] text-red-600 dark:text-red-400">
          <AlertCircle className="w-3.5 h-3.5 mt-px shrink-0" />
          <span>{failure}</span>
        </p>
      ) : test.status === 'ok' && test.message ? (
        <p aria-live="polite" className="flex items-start gap-1.5 text-[0.6875rem] text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5 mt-px shrink-0" />
          <span>{test.message}</span>
        </p>
      ) : null}
    </div>
  );
}
