'use client';

import React from 'react';
import { Check, Loader2 } from '@/components/ui/icons';
import { SETTINGS_INPUT_CLASS } from '@/components/settings/ui';
import { useAccountServerForm } from '@/hooks/settings/useAccountServerForm';
import type { Account } from '@/types';
import { ImapServerFields } from './ImapServerFields';
import { SmtpCheckRow } from './SmtpCheckRow';
import { SmtpServerFields } from './SmtpServerFields';

interface RepairAccountPanelProps {
  account: Account;
  onDone: () => void;
}

export function RepairAccountPanel({ account, onDone }: RepairAccountPanelProps) {
  const { form, smtpTest, saving, error, isDirty, updateForm, save } = useAccountServerForm(account);

  const hasDetails = Boolean(account.imapHost);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (await save()) onDone();
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
      <div>
        <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">Repair account</h4>
        <p className="mt-0.5 text-neutral-500 dark:text-neutral-400">
          Changed your password or mail server? Update it here. AirSend checks the new settings with your mail server
          before saving. Leave a password empty to keep the current one.
        </p>
      </div>

      {hasDetails ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">Display name</span>
              <input
                type="text"
                value={form.displayName}
                onChange={(event) => updateForm({ displayName: event.target.value })}
                className={`${SETTINGS_INPUT_CLASS} w-full`}
              />
            </label>
            <label className="block">
              <span className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">Email address</span>
              <input type="email" value={account.email} disabled className={`${SETTINGS_INPUT_CLASS} w-full opacity-60 cursor-not-allowed`} />
            </label>
          </div>

          <ImapServerFields form={form} onChange={updateForm} lockUsername />
          <SmtpServerFields form={form} onChange={updateForm} />
          <SmtpCheckRow test={smtpTest} onTest={() => void smtpTest.test(form)} saveError={error} />
        </>
      ) : (
        <div className="space-y-2">
          <label className="block">
            <span className="text-[0.6875rem] text-neutral-600 dark:text-neutral-400 block mb-1">Password for {account.email}</span>
            <input
              type="password"
              autoFocus
              autoComplete="current-password"
              value={form.imapPassword}
              onChange={(event) => updateForm({ imapPassword: event.target.value })}
              className={`${SETTINGS_INPUT_CLASS} w-full sm:w-80`}
            />
          </label>
          <p className="text-neutral-500 dark:text-neutral-400">Sign in first. Your server settings appear here afterwards.</p>
          {error && (
            <p role="alert" className="text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
        </div>
      )}

      <div className="flex justify-end pt-3 border-t border-neutral-200 dark:border-neutral-800">
        <button
          type="submit"
          disabled={!isDirty || saving}
          className="h-8 px-4 bg-accent hover:bg-accent-hover text-white font-semibold rounded flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
          <span>{saving ? 'Checking…' : 'Check and save'}</span>
        </button>
      </div>
    </form>
  );
}
