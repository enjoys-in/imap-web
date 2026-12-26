'use client';

import React, { useState } from 'react';
import { UserPlus } from '@/components/ui/icons';
import type { Account } from '@/types';
import { useAccounts } from '@/hooks/useEmailsQuery';
import { useSession } from '@/components/providers/SessionProvider';
import { SettingsCard, SettingsPage } from '@/components/settings/ui';
import { AccountRowItem } from './AccountRowItem';
import { AddAccountModal } from './AddAccountModal';
import { ConfigureAccountModal } from './ConfigureAccountModal';
import { SmtpSetupBanner } from './SmtpSetupBanner';

function AccountRowSkeleton() {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <div className="w-8 h-8 rounded-full bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
      <div className="space-y-1.5 flex-1">
        <div className="h-3 w-52 rounded bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
        <div className="h-2.5 w-24 rounded bg-neutral-200 dark:bg-neutral-800 animate-pulse" />
      </div>
    </div>
  );
}

export function AccountsManager() {
  const { data: accounts = [], isLoading, isError } = useAccounts();
  const { account: signedIn } = useSession();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);

  return (
    <SettingsPage
      title="Your accounts"
      description="Mailboxes connected to AirSend. Manage alerts, list layout, composition and sync per account."
      actions={
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="h-8 px-4 bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-semibold rounded flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Add account</span>
        </button>
      }
    >
      {accounts.map((acc) => (
        <SmtpSetupBanner key={acc.id} account={acc} />
      ))}

      <SettingsCard title="Email accounts">
        {isLoading && <AccountRowSkeleton />}
        {!isLoading && accounts.length === 0 && (
          <p className="text-neutral-500">
            {isError ? 'Accounts could not be loaded. Check your connection and reload.' : 'No accounts yet.'}
          </p>
        )}
        {accounts.map((acc) => (
          <AccountRowItem
            key={acc.id}
            account={acc}
            isSignedIn={acc.email.toLowerCase() === signedIn?.email?.toLowerCase()}
            onManage={setEditing}
          />
        ))}
      </SettingsCard>

      {isAddOpen && <AddAccountModal onClose={() => setIsAddOpen(false)} />}
      {editing && <ConfigureAccountModal key={editing.id} account={editing} onClose={() => setEditing(null)} />}
    </SettingsPage>
  );
}
