'use client';

import React, { useState } from 'react';
import { useAccounts } from '@/hooks/useEmailsQuery';
import { useSession } from '@/components/providers/SessionProvider';
import { SettingsCard, SettingsField, SettingsPage, SettingsSelect } from '@/components/settings/ui';
import { AccountServerForm } from './AccountServerForm';

export function AccountGeneralSettingsView() {
  const { data: accounts = [], isLoading } = useAccounts();
  const { account: signedIn } = useSession();
  const [pickedId, setPickedId] = useState('');

  const fallback = accounts.find((a) => a.email.toLowerCase() === signedIn?.email?.toLowerCase()) ?? accounts[0];
  const account = accounts.find((a) => a.id === pickedId) ?? fallback;

  if (!account) {
    return (
      <SettingsPage title="General & server">
        <SettingsCard>
          {isLoading ? (
            <div className="h-24 rounded bg-neutral-100 dark:bg-neutral-800/60 animate-pulse" aria-busy="true" />
          ) : (
            <p className="text-neutral-500">No account is signed in.</p>
          )}
        </SettingsCard>
      </SettingsPage>
    );
  }

  const picker =
    accounts.length > 1 ? (
      <SettingsCard>
        <SettingsField label="Account">
          <SettingsSelect
            value={account.id}
            options={accounts.map((a) => ({ value: a.id, label: a.email }))}
            onChange={setPickedId}
          />
        </SettingsField>
      </SettingsCard>
    ) : undefined;

  return <AccountServerForm key={account.id} account={account} accountPicker={picker} />;
}
