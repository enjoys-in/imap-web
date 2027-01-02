'use client';

import React, { useMemo } from 'react';
import { ChevronDown } from '@/components/ui/icons';
import { useAccounts, useFolders } from '@/hooks/useEmailsQuery';
import { useComposeStore } from '@/stores/useComposeStore';
import { useMailStore } from '@/stores/useMailStore';
import { splitSharedFolders, type SharedMailbox } from '@/lib/sharedFolders';
import type { ComposeFrom } from '@/lib/compose/composeFrom';
import type { Account } from '@/types';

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

function accountNote(account: Account): string | null {
  if (account.requiresSignIn) return 'sign in again';
  if (account.smtpConfigured === false) return 'no SMTP, can’t send';
  return null;
}

/** Read & write can send as the mailbox; read only is listed but can't be picked. */
function sharedLabel(mailbox: SharedMailbox): string {
  if (mailbox.access === 'write') return `${mailbox.name} · Read & write`;
  if (mailbox.access === 'read') return `${mailbox.name} · Read only`;
  return mailbox.name;
}

/**
 * The compose From line: the accounts signed in here and the mailboxes shared
 * with the active one. Shown only when there is more than one to choose from.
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

  const selected = valueOf(from ?? { accountId: activeAccountId });
  const onChange = (value: string) => {
    const next = fromOf(value);
    updateFields({ from: !next.sharedAddress && next.accountId === activeAccountId ? undefined : next });
  };

  return (
    <div className="flex items-center gap-2 py-0.5 border-b border-neutral-100 dark:border-neutral-800">
      <label htmlFor="compose-from" className="w-10 shrink-0 font-medium text-neutral-500">
        From
      </label>
      <div className="relative flex-1 min-w-0">
        <select
          id="compose-from"
          value={selected}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none truncate bg-transparent py-1 pr-6 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none cursor-pointer"
        >
          {accountList.map((account) => {
            const note = accountNote(account);
            return (
              <option key={account.id} value={`${ACCOUNT}${account.id}`} disabled={Boolean(note)}>
                {account.displayName && account.displayName !== account.email
                  ? `${account.displayName} <${account.email}>`
                  : account.email}
                {note ? ` (${note})` : ''}
              </option>
            );
          })}
          {sharedMailboxes.length > 0 && (
            <optgroup label="Shared">
              {sharedMailboxes.map((mailbox) => (
                <option
                  key={mailbox.key}
                  value={`${SHARED}${activeAccountId}|${mailbox.name}`}
                  disabled={mailbox.access === 'read'}
                >
                  {sharedLabel(mailbox)}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <ChevronDown className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
      </div>
    </div>
  );
}
