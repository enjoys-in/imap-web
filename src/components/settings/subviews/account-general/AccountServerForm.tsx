'use client';

import React, { useMemo, useState } from 'react';
import { Globe, KeyRound } from '@/components/ui/icons';
import type { Account, AccountFormData } from '@/types';
import { formFromAccount } from '@/lib/accountProvisioning';
import { useAccountProvisioning } from '@/hooks/settings/useAccountProvisioning';
import { useToastStore } from '@/stores/useToastStore';
import { SETTINGS_INPUT_CLASS, SettingsCard, SettingsField, SettingsPage } from '@/components/settings/ui';
import { ImapServerFields } from '../../ImapServerFields';
import { SmtpServerFields } from '../../SmtpServerFields';
import { ProvisioningStatus } from '../../ProvisioningStatus';

interface AccountServerFormProps {
  /** Mount with `key={account.id}` so the form starts from that account. */
  account: Account;
  accountPicker?: React.ReactNode;
}

const EDITABLE: (keyof AccountFormData)[] = [
  'displayName', 'imapHost', 'imapPort', 'imapSecurity', 'imapUsername', 'imapPassword',
  'useSameAuth', 'smtpHost', 'smtpPort', 'smtpSecurity', 'smtpUsername', 'smtpPassword',
];

/**
 * Identity and server settings for the signed-in mailbox. imap-api stores
 * credentials only after re-verifying them, so every change needs the password.
 */
export function AccountServerForm({ account, accountPicker }: AccountServerFormProps) {
  const initial = useMemo(() => formFromAccount(account), [account]);
  const [form, setForm] = useState<AccountFormData>(initial);
  const provisioning = useAccountProvisioning();
  const addToast = useToastStore((s) => s.addToast);

  const updateForm = (updates: Partial<AccountFormData>) => setForm((prev) => ({ ...prev, ...updates }));
  const isDirty = EDITABLE.some((key) => form[key] !== initial[key]);

  const handleSave = async () => {
    if (await provisioning.run(form)) {
      setForm((prev) => ({ ...prev, imapPassword: '', smtpPassword: '' }));
      addToast({ title: 'Account updated', description: `Server settings saved for ${account.email}.`, type: 'success' });
    }
  };

  return (
    <SettingsPage
      title="General & server"
      description="Your name and the IMAP / SMTP servers AirSend uses for this mailbox."
      onSave={() => void handleSave()}
      onDiscard={() => setForm(initial)}
      isDirty={isDirty && !provisioning.isRunning}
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
        description="Saving re-checks both servers with the password below. Accounts added with Google or Microsoft sign-in should use that sign-in again instead."
      >
        <div className="space-y-3 [&>div:first-child]:pt-0 [&>div:first-child]:border-t-0">
          <ImapServerFields form={form} onChange={updateForm} />
          <div id="smtp" className="scroll-mt-4">
            <SmtpServerFields form={form} onChange={updateForm} />
          </div>
        </div>
        <ProvisioningStatus {...provisioning} />
      </SettingsCard>
    </SettingsPage>
  );
}
