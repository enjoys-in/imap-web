'use client';

import React from 'react';
import { KeyRound } from '@/components/ui/icons';
import { useAppPasswords } from '@/hooks/settings/useAppPasswords';
import { SettingsCard } from '@/components/settings/ui';

const formatDate = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : 'Never');

export function AppPasswordsCard() {
  const { passwords, isLoading, error } = useAppPasswords();

  return (
    <SettingsCard
      title="App passwords"
      icon={KeyRound}
      description="Calendar and contacts apps sign in with your email and an app password, never your mail password."
    >
      {isLoading ? (
        <div className="h-10 rounded bg-neutral-100 dark:bg-neutral-800/60 animate-pulse" aria-busy="true" />
      ) : error ? (
        <p className="text-[0.6875rem] text-red-600 dark:text-red-400">{error}</p>
      ) : passwords.length === 0 ? (
        <p className="text-[0.6875rem] text-neutral-500">No app passwords yet.</p>
      ) : (
        passwords.map((pw) => (
          <div key={pw.id} className="min-w-0">
            <span className="font-semibold text-neutral-900 dark:text-neutral-100 block truncate">{pw.label}</span>
            <span className="text-[0.6875rem] text-neutral-500">
              Created {formatDate(pw.created_at)} · Last used {formatDate(pw.last_used_at)}
            </span>
          </div>
        ))
      )}
    </SettingsCard>
  );
}
