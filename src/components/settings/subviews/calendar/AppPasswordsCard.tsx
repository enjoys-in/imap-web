'use client';

import React, { useState } from 'react';
import { KeyRound, Plus, Trash2, X } from '@/components/ui/icons';
import { useAppPasswords } from '@/hooks/settings/useAppPasswords';
import { SETTINGS_BUTTON_CLASS, SETTINGS_INPUT_CLASS, SettingsCard } from '@/components/settings/ui';
import { CopyField } from './CopyField';

const formatDate = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : 'Never');

/** Create, list and revoke the passwords CalDAV / CardDAV apps sign in with. */
export function AppPasswordsCard() {
  const { passwords, isLoading, error, create, isCreating, created, dismissCreated, revoke, revokingId } =
    useAppPasswords();
  const [label, setLabel] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    create(label || 'App password', { onSuccess: () => setLabel('') });
  };

  return (
    <SettingsCard
      title="App passwords"
      icon={KeyRound}
      description="Calendar and contacts apps sign in with your email and an app password, never your mail password."
    >
      <form onSubmit={handleCreate} className="flex items-center gap-2">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={256}
          placeholder="Name, e.g. iPhone Calendar"
          aria-label="App password name"
          className={`${SETTINGS_INPUT_CLASS} flex-1`}
        />
        <button type="submit" disabled={isCreating} className={SETTINGS_BUTTON_CLASS}>
          <Plus className="w-3.5 h-3.5" />
          <span>{isCreating ? 'Creating…' : 'Create'}</span>
        </button>
      </form>

      {created?.password && (
        <div className="p-3 rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] text-emerald-900 dark:text-emerald-200">
              <strong>{created.label}</strong>: copy this password now. It will not be shown again.
            </p>
            <button type="button" onClick={dismissCreated} aria-label="Dismiss" className="text-emerald-700 dark:text-emerald-300 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <CopyField value={created.password} label="New app password" />
        </div>
      )}

      {isLoading ? (
        <div className="h-10 rounded bg-neutral-100 dark:bg-neutral-800/60 animate-pulse" aria-busy="true" />
      ) : error ? (
        <p className="text-[11px] text-red-600 dark:text-red-400">{error}</p>
      ) : passwords.length === 0 ? (
        <p className="text-[11px] text-neutral-500">No app passwords yet.</p>
      ) : (
        passwords.map((pw) => (
          <div key={pw.id} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="font-semibold text-neutral-900 dark:text-neutral-100 block truncate">{pw.label}</span>
              <span className="text-[11px] text-neutral-500">
                Created {formatDate(pw.created_at)} · Last used {formatDate(pw.last_used_at)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => revoke(pw.id)}
              disabled={revokingId === pw.id}
              className={`${SETTINGS_BUTTON_CLASS} text-red-600 dark:text-red-400`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{revokingId === pw.id ? 'Revoking…' : 'Revoke'}</span>
            </button>
          </div>
        ))
      )}
    </SettingsCard>
  );
}
