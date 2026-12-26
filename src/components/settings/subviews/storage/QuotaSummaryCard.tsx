'use client';

import React from 'react';
import { HardDrive, RefreshCw } from '@/components/ui/icons';
import { useQuota } from '@/hooks/useEmailsQuery';
import { quotaUsage } from '@/lib/quotaUsage';
import { formatFileSize } from '@/lib/utils';
import { QUOTA_FULL_GRADIENT } from '@/components/mail/folders/SidebarQuota';
import { SETTINGS_BUTTON_CLASS, SettingsCard } from '@/components/settings/ui';

/** Mailbox storage reported by the IMAP server (RFC 2087 QUOTA). */
export function QuotaSummaryCard() {
  const { data: quota, isLoading, isFetching, isError, refetch } = useQuota();
  const usage = quotaUsage(quota);

  return (
    <SettingsCard
      title="Mailbox storage"
      icon={HardDrive}
      actions={
        <button type="button" onClick={() => void refetch()} disabled={isFetching} className={SETTINGS_BUTTON_CLASS}>
          <RefreshCw className={isFetching ? 'w-3.5 h-3.5 animate-spin' : 'w-3.5 h-3.5'} />
          <span>Refresh</span>
        </button>
      }
    >
      {isLoading ? (
        <div className="space-y-2" aria-busy="true">
          <div className="h-3 w-48 rounded bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
          <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
        </div>
      ) : usage ? (
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-semibold text-neutral-800 dark:text-neutral-200">
              {formatFileSize(usage.usedBytes)} of {formatFileSize(usage.limitBytes)} used
            </span>
            <span className="text-neutral-500">{usage.percent}%</span>
          </div>
          <div
            className="w-full h-1.5 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={usage.percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full relative overflow-hidden" style={{ width: `${usage.percent}%` }}>
              <div
                className="absolute inset-y-0 left-0"
                style={{ width: `${usage.percent > 0 ? 10000 / usage.percent : 100}%`, background: QUOTA_FULL_GRADIENT }}
              />
            </div>
          </div>
          <p className="text-[0.6875rem] text-neutral-500">
            {formatFileSize(Math.max(0, usage.limitBytes - usage.usedBytes))} free
            {usage.messages ? ` · ${usage.messages.used.toLocaleString()} of ${usage.messages.limit.toLocaleString()} messages` : ''}
          </p>
        </div>
      ) : (
        <p className="text-[0.6875rem] text-neutral-500">
          {isError ? 'This mail server does not report a storage quota.' : 'No storage limit is reported for this mailbox.'}
        </p>
      )}
    </SettingsCard>
  );
}
