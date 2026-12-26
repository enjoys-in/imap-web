'use client';

import React from 'react';
import { AlertCircle, Loader2 } from '@/components/ui/icons';
import type { ProvisioningState } from '@/hooks/settings/useAccountProvisioning';

/** Progress bar and server messages while an account is being verified, or the error it failed with. */
export function ProvisioningStatus({ isRunning, progress, message, error }: ProvisioningState) {
  if (error) {
    return (
      <p role="alert" className="flex items-start gap-1.5 text-[11px] text-red-600 dark:text-red-400">
        <AlertCircle className="w-3.5 h-3.5 mt-px shrink-0" />
        <span>{error}</span>
      </p>
    );
  }
  if (!isRunning) return null;
  return (
    <div className="space-y-1.5" aria-live="polite">
      <div className="flex items-center gap-1.5 text-[11px] text-neutral-600 dark:text-neutral-300">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0078d4]" />
        <span className="truncate">{message || 'Working…'}</span>
      </div>
      <div className="h-1 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
        <div className="h-full bg-[#0078d4] transition-all" style={{ width: `${Math.max(5, progress)}%` }} />
      </div>
    </div>
  );
}
