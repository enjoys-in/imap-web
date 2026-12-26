'use client';

import React from 'react';
import { Download, RefreshCw } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SettingsCard } from '@/components/settings/ui';
import { useAppUpdate, type UpdateStatus } from '@/hooks/settings/useAppUpdate';
import { cn } from '@/lib/utils';

const STATUS_TEXT: Partial<Record<UpdateStatus, string>> = {
  current: 'You are on the latest version.',
  error: 'Could not reach the server to check for updates.',
};

export function AboutSettingsBrandingCard() {
  const { appName, version, environment, status, deployedVersion, check, apply } = useAppUpdate();

  return (
    <SettingsCard>
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-accent to-[#50e6ff] flex items-center justify-center text-white font-bold text-lg shadow-md shrink-0">
          {appName.slice(0, 2).toUpperCase()}
        </div>
        <div className="space-y-1 min-w-0">
          <h3 className="font-bold text-sm text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <span>{appName} Mail &amp; Calendar</span>
            {version && (
              <span className="px-1.5 py-0.5 rounded text-[0.625rem] bg-accent/10 text-accent-fg font-semibold">v{version}</span>
            )}
          </h3>
          <p className="text-neutral-500 text-[0.6875rem]">Web mail and calendar for IMAP/SMTP and CalDAV/CardDAV servers.</p>
          {environment && <p className="text-neutral-400 text-[0.625rem]">Build: {environment}</p>}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {status === 'available' ? (
          <button
            type="button"
            onClick={apply}
            className="h-8 px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{deployedVersion ? `Reload to update to v${deployedVersion}` : 'Reload to update'}</span>
          </button>
        ) : (
          <button type="button" onClick={() => void check()} disabled={status === 'checking'} className={SETTINGS_BUTTON_CLASS}>
            <RefreshCw className={cn('w-3.5 h-3.5', status === 'checking' && 'animate-spin')} />
            <span>{status === 'checking' ? 'Checking…' : 'Check for updates'}</span>
          </button>
        )}
        {STATUS_TEXT[status] && (
          <span className={cn('text-[0.6875rem]', status === 'error' ? 'text-red-600 dark:text-red-400' : 'text-neutral-500')}>
            {STATUS_TEXT[status]}
          </span>
        )}
      </div>
    </SettingsCard>
  );
}
