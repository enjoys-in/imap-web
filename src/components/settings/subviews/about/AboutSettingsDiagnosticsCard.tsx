'use client';

import React, { useState } from 'react';
import { ClipboardCopy, RefreshCw, Server } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SettingsCard } from '@/components/settings/ui';
import { useConnectionStatus, useJobList, useServerCapabilities } from '@/hooks/useEmailsQuery';
import { capabilitiesApi } from '@/lib/api';
import { buildDiagnosticsReport, capabilityNames, hasCapability } from '@/lib/diagnosticsReport';
import { isLive, liveUpdatesLabel } from '@/lib/liveUpdates';
import { cn } from '@/lib/utils';
import { useToastStore } from '@/stores/useToastStore';

const EXTENSIONS = [
  'IMAP4REV1', 'IDLE', 'QUOTA', 'MOVE', 'SORT', 'THREAD', 'CONDSTORE', 'QRESYNC',
  'UIDPLUS', 'LITERAL+', 'ESEARCH', 'NAMESPACE', 'ENABLE', 'SPECIAL-USE', 'COMPRESS',
] as const;

function Tile({ label, dot, children }: { label: string; dot: string; children: React.ReactNode }) {
  return (
    <div className="p-3 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-elevated/40 space-y-1 min-w-0">
      <span className="text-[0.625rem] text-neutral-400 uppercase font-semibold tracking-wider">{label}</span>
      <div className="flex items-center gap-2 font-medium truncate">
        <span className={cn('w-2 h-2 rounded-full shrink-0', dot)} />
        <span className="truncate">{children}</span>
      </div>
    </div>
  );
}

/** Live IMAP connection state and the server's advertised extensions. */
export function AboutSettingsDiagnosticsCard() {
  const addToast = useToastStore((s) => s.addToast);
  const [refreshing, setRefreshing] = useState(false);
  const connection = useConnectionStatus();
  const capabilities = useServerCapabilities();
  const { data: jobs } = useJobList(5);
  const conn = connection.isError ? undefined : connection.data;
  const caps = capabilities.data;
  const names = capabilityNames(caps);

  const refreshCapabilities = async () => {
    setRefreshing(true);
    const report = await capabilitiesApi.refreshCapabilities();
    await Promise.all([capabilities.refetch(), connection.refetch()]);
    setRefreshing(false);
    addToast(
      report
        ? { title: 'Capabilities refreshed', description: 'Re-read the extension list from the IMAP server.', type: 'success' }
        : { title: 'Refresh failed', description: 'The server could not re-query the IMAP capabilities.', type: 'error' }
    );
  };

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(buildDiagnosticsReport({ connection: conn, capabilities: caps, jobs }));
      addToast({ title: 'Diagnostics copied', description: 'Paste it into a support request. It holds no passwords or mail.', type: 'success' });
    } catch {
      addToast({ title: 'Copy failed', description: 'The browser blocked clipboard access.', type: 'error' });
    }
  };

  const connectionText = connection.isLoading ? 'Checking…' : !conn ? 'Unavailable' : conn.connected ? 'Connected' : 'Disconnected';
  const connectionDot = conn?.connected ? 'bg-emerald-500' : connection.isLoading ? 'bg-neutral-400 animate-pulse' : conn ? 'bg-rose-500' : 'bg-neutral-400';

  return (
    <SettingsCard
      title="IMAP connection & capabilities"
      icon={Server}
      actions={
        <>
          <button type="button" onClick={() => void copyReport()} className={SETTINGS_BUTTON_CLASS}>
            <ClipboardCopy className="w-3.5 h-3.5" />
            <span>Copy diagnostics</span>
          </button>
          <button type="button" onClick={() => void refreshCapabilities()} disabled={refreshing} className={SETTINGS_BUTTON_CLASS}>
            <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin text-accent-fg')} />
            <span>Refresh</span>
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Tile label="Connection" dot={connectionDot}>{connectionText}</Tile>
        <Tile label="Live updates" dot={isLive(conn) ? 'bg-emerald-500' : 'bg-neutral-400'}>
          <span title={conn ? liveUpdatesLabel(conn) : undefined}>{conn ? liveUpdatesLabel(conn) : '—'}</span>
        </Tile>
        <Tile label="Selected mailbox" dot="bg-neutral-400">
          <span className="font-mono">{conn?.currentMailbox || '—'}</span>
        </Tile>
      </div>

      <div className="space-y-2">
        <span className="text-[0.6875rem] font-semibold text-neutral-700 dark:text-neutral-300">Server extensions</span>
        {capabilities.isLoading ? (
          <div className="h-6 w-2/3 rounded bg-neutral-100 dark:bg-neutral-800 animate-pulse" />
        ) : names.length === 0 ? (
          <p className="text-[0.6875rem] text-neutral-400">The server did not report its capabilities.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {EXTENSIONS.map((label) => (
              <span
                key={label}
                title={hasCapability(names, label) ? 'Supported' : 'Not supported'}
                className={cn(
                  'px-2 py-0.5 rounded text-[0.625rem] font-mono font-medium border',
                  hasCapability(names, label)
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                    : 'bg-neutral-100 text-neutral-400 line-through dark:bg-neutral-800 dark:text-neutral-500 border-neutral-200 dark:border-neutral-700'
                )}
              >
                {label}
              </span>
            ))}
          </div>
        )}
      </div>
    </SettingsCard>
  );
}
