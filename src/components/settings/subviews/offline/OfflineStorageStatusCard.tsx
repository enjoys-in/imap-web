'use client';

import React from 'react';
import { Eraser, HardDrive, Lock, RefreshCw, Trash2 } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SettingsCard } from '@/components/settings/ui';
import { useOfflineStorageStatus } from '@/hooks/settings/useOfflineStorageStatus';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { formatBytes, type StorageOverview } from '@/lib/offline/storageOverview';
import { cn } from '@/lib/utils';

const SYNC_TEXT: Record<StorageOverview['periodicSync'], string> = {
  registered: 'Registered (installed app)',
  off: 'Off',
  'not-permitted': 'Not available in a browser tab — install AirSend as an app',
  unsupported: 'Not supported by this browser',
};

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="p-2.5 rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-elevated/50">
      <div className="text-[0.625rem] uppercase tracking-wider font-semibold text-neutral-400">{label}</div>
      <div className="mt-0.5 font-semibold text-neutral-800 dark:text-neutral-100">{value}</div>
    </div>
  );
}

/** Real usage of this device's storage, with sync and clean-up actions. */
export function OfflineStorageStatusCard() {
  const { isOnline } = useNetworkStatus();
  const { overview: o, busy, syncNow, applyRetention, clearAll, persist, syncBlocked, syncCooldown } =
    useOfflineStorageStatus();
  const usedShare = o?.usage != null && o.quota ? Math.min(100, (o.usage / o.quota) * 100) : null;

  return (
    <SettingsCard
      title="Storage on this device"
      icon={HardDrive}
      actions={
        <span className="flex items-center gap-1.5 text-[0.6875rem] font-medium text-neutral-600 dark:text-neutral-300">
          <span className={cn('w-2 h-2 rounded-full', isOnline ? 'bg-green-500' : 'bg-amber-500')} />
          {isOnline ? 'Online' : 'Working offline'}
        </span>
      }
    >
      {!o ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-12 rounded-md bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Stat label="Messages" value={o.mail.messages.toLocaleString()} />
            <Stat label="Message bodies" value={o.mail.bodies.toLocaleString()} />
            <Stat label="Attachments" value={`${o.attachments.files} · ${formatBytes(o.attachments.bytes)}`} />
            <Stat label="Site storage" value={`${formatBytes(o.usage)} of ${formatBytes(o.quota)}`} />
          </div>
          {usedShare !== null && (
            <div className="h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
              <div className="h-full bg-accent" style={{ width: `${Math.max(usedShare, 1)}%` }} />
            </div>
          )}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.6875rem] text-neutral-500 dark:text-neutral-400">
            <dt>Offline app shell</dt>
            <dd className="text-neutral-800 dark:text-neutral-200">{o.offlineWorker ? 'Installed' : 'Not installed'}</dd>
            <dt>Background sync</dt>
            <dd className="text-neutral-800 dark:text-neutral-200">{SYNC_TEXT[o.periodicSync]}</dd>
            <dt>Protected from eviction</dt>
            <dd className="text-neutral-800 dark:text-neutral-200">
              {o.persisted === null ? 'Unknown' : o.persisted ? 'Yes' : 'No — the browser may clear it when space runs low'}
            </dd>
          </dl>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => void syncNow()} disabled={busy !== null || !isOnline || syncBlocked} className={SETTINGS_BUTTON_CLASS}>
          <RefreshCw className={cn('w-3.5 h-3.5', busy === 'sync' && 'animate-spin')} />
          <span>{syncBlocked && syncCooldown ? `Sync again in ${syncCooldown}` : 'Sync now'}</span>
        </button>
        <button type="button" onClick={() => void applyRetention()} disabled={busy !== null} className={SETTINGS_BUTTON_CLASS}>
          <Eraser className="w-3.5 h-3.5" />
          <span>Apply offline rules now</span>
        </button>
        {o?.persisted === false && (
          <button type="button" onClick={() => void persist()} disabled={busy !== null} className={SETTINGS_BUTTON_CLASS}>
            <Lock className="w-3.5 h-3.5" />
            <span>Protect storage</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => void clearAll()}
          disabled={busy !== null}
          className={cn(SETTINGS_BUTTON_CLASS, 'text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30')}
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear offline data</span>
        </button>
      </div>
    </SettingsCard>
  );
}
