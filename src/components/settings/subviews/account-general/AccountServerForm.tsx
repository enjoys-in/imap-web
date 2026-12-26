'use client';

import React, { useMemo, useState } from 'react';
import { Globe, KeyRound } from '@/components/ui/icons';
import type { Account, AccountFormData } from '@/types';
import { formFromAccount } from '@/lib/accountProvisioning';
import { buildAccountUpdate, smtpFromForm, validateSmtpForm } from '@/lib/accountUpdate';
import { useAccountUpdate, useSmtpTest } from '@/hooks/settings/useAccountServer';
import { useToastStore } from '@/stores/useToastStore';
import { SETTINGS_INPUT_CLASS, SettingsCard, SettingsField, SettingsPage } from '@/components/settings/ui';
import { ImapServerFields } from '../../ImapServerFields';
import { SmtpServerFields } from '../../SmtpServerFields';
import { SmtpCheckRow } from '../../SmtpCheckRow';

interface AccountServerFormProps {
  /** Mount with `key={account.id}` so the form starts from that account. */
  account: Account;
  accountPicker?: React.ReactNode;
}

const EDITABLE: (keyof AccountFormData)[] = [
  'displayName', 'imapPassword', 'useSameAuth', 'smtpHost', 'smtpPort', 'smtpSecurity', 'smtpUsername', 'smtpPassword',
];

/**
 * Identity and server settings for the signed-in mailbox, saved with
 * PATCH /accounts/:id. imap-api checks new SMTP settings and a new IMAP
 * password against the servers before storing them.
 */
export function AccountServerForm({ account, accountPicker }: AccountServerFormProps) {
  const initial = useMemo(() => formFromAccount(account), [account]);
  const [form, setForm] = useState<AccountFormData>(initial);
  const smtpTest = useSmtpTest();
  const { saving, error, setError, save } = useAccountUpdate();
  const addToast = useToastStore((s) => s.addToast);
  const sendingOff = account.smtpConfigured === false;

  const updateForm = (updates: Partial<AccountFormData>) => {
    setForm((prev) => ({ ...prev, ...updates }));
    smtpTest.reset();
    setError(null);
  };
  const isDirty = EDITABLE.some((key) => form[key] !== initial[key]);

  const handleSave = async () => {
    const { update, error: invalid } = buildAccountUpdate(account, initial, form);
    if (invalid) return setError(invalid);
    if (!update) return;
    const saved = await save(account.id, update);
    if (saved) {
      setForm((prev) => ({ ...prev, imapPassword: '', smtpPassword: '' }));
      if (saved.smtpWarning) {
        addToast({ title: 'Saved, but sending is off', description: saved.smtpWarning, type: 'warning' });
        return;
      }
      addToast({ title: 'Account updated', description: `Settings saved for ${account.email}.`, type: 'success' });
    }
  };

  const enableSending = async () => {
    const invalid = validateSmtpForm(form);
    if (invalid) return setError(invalid);
    const saved = await save(account.id, { smtp: smtpFromForm(form) });
    if (saved) {
      setForm((prev) => ({ ...prev, smtpPassword: '' }));
      if (saved.smtpWarning) {
        addToast({ title: 'Saved, but sending is off', description: saved.smtpWarning, type: 'warning' });
        return;
      }
      addToast({ title: 'Sending is on', description: `You can now send mail from ${account.email}.`, type: 'success' });
    }
  };

  return (
    <SettingsPage
      title="General & server"
      description="Your name and the IMAP / SMTP servers AirSend uses for this mailbox."
      onSave={() => void handleSave()}
      onDiscard={() => {
        setForm(initial);
        setError(null);
      }}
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
        description="Leave passwords empty to keep the ones AirSend has. The IMAP server and username are fixed for an account: to move to another server, remove the account and add it again. Accounts added with Google or Microsoft sign-in have no password to change."
      >
        <div className="space-y-3 [&>div:first-child]:pt-0 [&>div:first-child]:border-t-0">
          <ImapServerFields form={form} onChange={updateForm} lockServer />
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
