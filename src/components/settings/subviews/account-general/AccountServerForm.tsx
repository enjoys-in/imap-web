'use client';

import React from 'react';
import { Globe, KeyRound } from '@/components/ui/icons';
import type { Account } from '@/types';
import { useAccountServerForm } from '@/hooks/settings/useAccountServerForm';
import { SETTINGS_INPUT_CLASS, SettingsCard, SettingsField, SettingsPage } from '@/components/settings/ui';
import { ImapServerFields } from '../../ImapServerFields';
import { SmtpServerFields } from '../../SmtpServerFields';
import { SmtpCheckRow } from '../../SmtpCheckRow';

interface AccountServerFormProps {
  /** Mount with `key={account.id}` so the form starts from that account. */
  account: Account;
  accountPicker?: React.ReactNode;
}

/**
 * Identity and server settings for the signed-in mailbox, saved with
 * PATCH /accounts/:id. imap-api checks new SMTP settings and a new IMAP
 * password against the servers before storing them.
 */
export function AccountServerForm({ account, accountPicker }: AccountServerFormProps) {
  const { form, smtpTest, saving, error, sendingOff, isDirty, updateForm, discard, save, enableSending } =
    useAccountServerForm(account);

  return (
    <SettingsPage
      title="General & server"
      description="Your name and the IMAP / SMTP servers AirSend uses for this mailbox."
      onSave={() => void save()}
      onDiscard={discard}
      isDirty={isDirty && !saving}
    >
      {accountPicker}

      <SettingsCard title="Identity" icon={Globe}>
        <SettingsField label="Your name" description="Shown as the sender name on mail you send.">
          <input
            type="text"
            value={form.displayName}
            onChange={(e) => updateForm({ displayName: e.target.value })}
            className={`${SETTINGS_INPUT_CLASS} w-64`}
          />
        </SettingsField>
        <SettingsField label="Email address">
          <span className="font-mono text-neutral-700 dark:text-neutral-300">{account.email}</span>
        </SettingsField>
      </SettingsCard>

      <SettingsCard
        title="Servers & credentials"
        icon={KeyRound}
        description="Leave passwords empty to keep the ones AirSend has. New settings are checked with your mail server before they are saved. Accounts added with Google or Microsoft sign-in have no password to change."
      >
        <div className="space-y-3 [&>div:first-child]:pt-0 [&>div:first-child]:border-t-0">
          <ImapServerFields form={form} onChange={updateForm} lockUsername />
          <div id="smtp" className="scroll-mt-4 space-y-3">
            <SmtpServerFields form={form} onChange={updateForm} />
            {sendingOff && (
              <p className="text-[0.6875rem] text-amber-700 dark:text-amber-400">
                Sending is off for this account. Enter the SMTP server, test it, then enable sending.
              </p>
            )}
            <SmtpCheckRow
              test={smtpTest}
              onTest={() => void smtpTest.test(form)}
              onEnable={sendingOff ? () => void enableSending() : undefined}
              enabling={saving}
              saveError={error}
            />
          </div>
        </div>
      </SettingsCard>
    </SettingsPage>
  );
}
