'use client';

import React, { useMemo } from 'react';
import { Lock, Users } from '@/components/ui/icons';
import { ThemedSelect, type ThemedSelectOption } from '@/components/ui/ThemedSelect';
import { useAccounts, useFolders } from '@/hooks/useEmailsQuery';
import { useComposeStore } from '@/stores/useComposeStore';
import { useMailStore } from '@/stores/useMailStore';
import { splitSharedFolders, type SharedMailbox } from '@/lib/sharedFolders';
import { accountColorClass } from '@/lib/accounts/unifiedInbox';
import { getTokenForAccount } from '@/lib/api/client';
import { READ_ONLY_MESSAGE } from '@/lib/sharedAccess';
import type { ComposeFrom } from '@/lib/compose/composeFrom';
import type { Account } from '@/types';
import { cn } from '@/lib/utils';

const ACCOUNT = 'acc:';
const SHARED = 'shared:';

const valueOf = (from: ComposeFrom): string =>
  from.sharedAddress ? `${SHARED}${from.accountId}|${from.sharedAddress}` : `${ACCOUNT}${from.accountId}`;

function fromOf(value: string): ComposeFrom {
  if (value.startsWith(SHARED)) {
    const [accountId, sharedAddress] = value.slice(SHARED.length).split('|');
    return { accountId, sharedAddress };
  }
  return { accountId: value.slice(ACCOUNT.length) };
}

function accountNote(account: Account, activeAccountId: string): string | null {
  if (account.requiresSignIn) return 'Sign in again';
  // Another account sends with its own session; without one it can't be picked.
  if (account.id !== activeAccountId && !getTokenForAccount({ accountId: account.id })) return 'Sign in again';
  if (account.smtpConfigured === false) return 'No SMTP, can’t send';
  return null;
}

const accountLabel = (account: Account) =>
  account.displayName && account.displayName !== account.email ? `${account.displayName} <${account.email}>` : account.email;

function AccessBadge({ mailbox }: { mailbox: SharedMailbox }) {
  if (!mailbox.access) return null;
  const readOnly = mailbox.access === 'read';
  return (
    <span
      className={cn(
        'ml-auto shrink-0 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[0.625rem] font-semibold',
        readOnly
          ? 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400'
          : 'bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300'
      )}
    >
      {readOnly && <Lock className="w-2.5 h-2.5" />}
      {readOnly ? 'Read only' : 'Read & write'}
    </span>
  );
}

/**
 * The compose From line: the accounts signed in here and the mailboxes shared
 * with the active one, in the app's themed drop-down. A mailbox shared read
 * only is listed but can't be picked. Shown only when there is a choice.
 */
export function ComposeFromSelect() {
  const from = useComposeStore((s) => s.from);
  const updateFields = useComposeStore((s) => s.updateFields);
  const activeAccountId = useMailStore((s) => s.selectedAccountId);
  const { data: accounts } = useAccounts();
  const { data: folders } = useFolders(activeAccountId);
  const sharedMailboxes = useMemo(() => (folders ? splitSharedFolders(folders).mailboxes : []), [folders]);

  const accountList = accounts ?? [];
  if (accountList.length < 2 && sharedMailboxes.length === 0) return null;

  const options: ThemedSelectOption<string>[] = [
    ...accountList.map((account, index) => {
      const note = accountNote(account, activeAccountId);
      return {
        value: `${ACCOUNT}${account.id}`,
        disabled: Boolean(note),
        title: note ?? undefined,
        triggerLabel: accountLabel(account),
        label: (
          <span className="flex items-center gap-2 min-w-0">
            <span className={cn('w-2 h-2 rounded-full shrink-0', accountColorClass(index))} aria-hidden />
            <span className="truncate">{accountLabel(account)}</span>
            {note && <span className="ml-auto shrink-0 text-[0.625rem] text-amber-600 dark:text-amber-400">{note}</span>}
          </span>
        ),
      };
    }),
    ...sharedMailboxes.map((mailbox) => {
      const readOnly = mailbox.access === 'read';
      return {
        value: `${SHARED}${activeAccountId}|${mailbox.name}`,
        group: 'Shared',
        disabled: readOnly,
        title: readOnly ? `${READ_ONLY_MESSAGE} You can't send as it.` : undefined,
        triggerLabel: (
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
            {mailbox.name}
            <span className="text-[0.625rem] font-semibold text-sky-700 dark:text-sky-300">Shared</span>
          </span>
        ),
        label: (
          <span className="flex items-center gap-2 min-w-0">
            <Users className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
            <span className="truncate">{mailbox.name}</span>
            <AccessBadge mailbox={mailbox} />
          </span>
        ),
      };
    }),
  ];

  const onChange = (value: string) => {
    const next = fromOf(value);
    updateFields({ from: !next.sharedAddress && next.accountId === activeAccountId ? undefined : next, edited: true });
  };

  return (
    <div className="flex items-center gap-2 py-0.5 border-b border-neutral-100 dark:border-neutral-800">
      <span id="compose-from-label" className="w-10 shrink-0 font-medium text-neutral-500">
        From
      </span>
      <ThemedSelect
        aria-label="From"
        value={valueOf(from ?? { accountId: activeAccountId })}
        options={options}
        onChange={onChange}
        className="flex-1 min-w-0 py-1 text-xs text-neutral-900 dark:text-neutral-100"
        listClassName="min-w-[320px]"
      />
    </div>
  );
}
