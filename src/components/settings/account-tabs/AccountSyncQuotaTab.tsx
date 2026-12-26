'use client';

import React from 'react';
import { Database, RefreshCw } from '@/components/ui/icons';
import { useAccountSync } from '@/hooks/settings/useAccountSync';
import { QuotaSummaryCard } from '@/components/settings/subviews/storage/QuotaSummaryCard';
import { SETTINGS_BUTTON_CLASS, SettingsCard, SettingsField, SettingsSelect } from '@/components/settings/ui';
import { useSyncFrequency } from '@/hooks/settings/useSyncFrequency';
import type { SyncFrequency } from '@/lib/api/handlers/syncFrequency';
import { liveUpdatesLabel } from '@/lib/liveUpdates';
import { cn } from '@/lib/utils';

const FREQUENCY_OPTIONS: { value: SyncFrequency; label: string }[] = [
  { value: 0, label: 'Automatic (every few seconds)' },
  { value: 1, label: 'Every minute' },
  { value: 5, label: 'Every 5 minutes' },
  { value: 15, label: 'Every 15 minutes' },
];

interface AccountSyncQuotaTabProps {
  accountId: string;
}

function StatusDot({ on }: { on: boolean }) {
  return <span className={cn('inline-block w-2 h-2 rounded-full mr-1.5', on ? 'bg-emerald-500' : 'bg-neutral-400')} />;
}

export function AccountSyncQuotaTab({ accountId }: AccountSyncQuotaTabProps) {
  const { connection, isCheckingConnection, isConnectionUnknown, isSyncing, lastSyncedAt, syncNow } = useAccountSync(accountId);

  const { frequency, isUnavailable, isSaving, change } = useSyncFrequency(accountId);

  return (
    <div className="space-y-4">
      <SettingsCard
        title="Synchronisation"
        icon={Database}
        description="How AirSend keeps this mailbox up to date while it is open."
      >
        <SettingsField label="Server connection">
          <span className="text-neutral-700 dark:text-neutral-300">
            {isCheckingConnection ? (
              'Checking…'
            ) : isConnectionUnknown ? (
              'Unavailable'
            ) : (
              <>
                <StatusDot on={Boolean(connection?.connected)} />
                {connection ? liveUpdatesLabel(connection) : 'Not connected'}
              </>
            )}
          </span>
        </SettingsField>
        <SettingsField
          label="Sync frequency"
          description={
            isUnavailable
              ? 'Your AirSend server does not support this setting yet.'
              : 'How often every folder is checked. New Inbox mail still arrives right away when your mail server can push it; otherwise it follows this schedule.'
          }
        >
          <SettingsSelect
            value={frequency ?? 0}
            options={FREQUENCY_OPTIONS}
            onChange={(minutes) => change(minutes)}
            disabled={frequency === undefined || isSaving}
          />
        </SettingsField>
        <SettingsField
          label="Sync all folders now"
          description={
            lastSyncedAt
              ? `Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}.`
              : 'Re-reads the folder list, counts and quota from the server.'
          }
        >
          <button type="button" onClick={() => void syncNow()} disabled={isSyncing} className={SETTINGS_BUTTON_CLASS}>
            <RefreshCw className={cn('w-3.5 h-3.5', isSyncing && 'animate-spin')} />
            <span>{isSyncing ? 'Syncing…' : 'Sync now'}</span>
          </button>
        </SettingsField>
      </SettingsCard>
      <QuotaSummaryCard />
    </div>
  );
}
