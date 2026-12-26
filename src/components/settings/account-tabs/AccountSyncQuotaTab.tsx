'use client';

import React from 'react';
import { Database, RefreshCw } from '@/components/ui/icons';
import { useAccountSync } from '@/hooks/settings/useAccountSync';
import { QuotaSummaryCard } from '@/components/settings/subviews/storage/QuotaSummaryCard';
import { SETTINGS_BUTTON_CLASS, SettingsCard, SettingsField } from '@/components/settings/ui';
import { cn } from '@/lib/utils';

interface AccountSyncQuotaTabProps {
  accountId: string;
}

function StatusDot({ on }: { on: boolean }) {
  return <span className={cn('inline-block w-2 h-2 rounded-full mr-1.5', on ? 'bg-emerald-500' : 'bg-neutral-400')} />;
}

export function AccountSyncQuotaTab({ accountId }: AccountSyncQuotaTabProps) {
  const { connection, isCheckingConnection, isConnectionUnknown, isSyncing, lastSyncedAt, syncNow } = useAccountSync(accountId);

  return (
    <div className="space-y-4">
      <SettingsCard
        title="Synchronisation"
        icon={Database}
        description="AirSend keeps an IMAP IDLE connection open and receives new mail as it arrives."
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
                {connection?.connected ? (connection.idling ? 'Connected, listening for new mail' : 'Connected') : 'Not connected'}
              </>
            )}
          </span>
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
