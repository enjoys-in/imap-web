'use client';

import React from 'react';
import { useAccounts } from '@/hooks/useEmailsQuery';
import { useSession } from '@/components/providers/SessionProvider';
import { SettingsPage } from '@/components/settings/ui';
import { QuotaSummaryCard } from './QuotaSummaryCard';
import { FolderUsageCard } from './FolderUsageCard';

/** Quota and folder sizes of the signed-in mailbox (the server reports quota for that account). */
export function StorageSettingsView() {
  const { data: accounts = [] } = useAccounts();
  const { account: signedIn } = useSession();
  const account = accounts.find((a) => a.email.toLowerCase() === signedIn?.email?.toLowerCase()) ?? accounts[0];

  return (
    <SettingsPage title="Storage" description={`Mailbox space for ${account?.email ?? 'your account'}.`}>
      <QuotaSummaryCard />
      {account && <FolderUsageCard accounts={accounts} activeAccountId={account.id} />}
    </SettingsPage>
  );
}
