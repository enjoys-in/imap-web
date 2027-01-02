'use client';

import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Folder, Trash2, Users } from '@/components/ui/icons';
import { useFolders } from '@/hooks/useEmailsQuery';
import { useFolderStore, useMailStore, useToastStore } from '@/stores';
import { SETTINGS_BUTTON_CLASS, SettingsCard } from '@/components/settings/ui';
import { getFolders } from '@/lib/api/handlers/folder';
import { getTokenForAccount } from '@/lib/api/client';
import { splitSharedFolders, type SharedFolderNode, type SharedMailbox } from '@/lib/sharedFolders';
import { cn } from '@/lib/utils';
import type { Account, MailFolder } from '@/types';

const countLabel = (f: MailFolder) =>
  `${f.totalCount.toLocaleString()} ${f.totalCount === 1 ? 'message' : 'messages'}${
    f.unreadCount > 0 ? ` · ${f.unreadCount.toLocaleString()} unread` : ''
  }`;

function FolderRow({ folder, depth = 0, action }: { folder: MailFolder; depth?: number; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5" style={depth ? { paddingLeft: `${depth}rem` } : undefined}>
      <div className="min-w-0">
        <span className="font-medium text-neutral-800 dark:text-neutral-200 block truncate">{folder.displayName}</span>
        <span className="text-[0.6875rem] text-neutral-500">{countLabel(folder)}</span>
      </div>
      {action}
    </div>
  );
}

/** Empty for Trash and Junk: asks for a second click. Only for the account this tab works in. */
function EmptyButton({ folder, accountId }: { folder: MailFolder; accountId: string }) {
  const emptyFolder = useMailStore((s) => s.emptyFolder);
  const addToast = useToastStore((s) => s.addToast);
  const [confirming, setConfirming] = useState(false);
  const [emptying, setEmptying] = useState(false);

  const handleEmpty = async () => {
    setConfirming(false);
    setEmptying(true);
    const res = await emptyFolder(folder.id);
    setEmptying(false);
    if (res.success) void useFolderStore.getState().syncFolders(accountId);
    addToast(
      res.success
        ? { title: 'Folder emptied', description: res.message || `${folder.displayName} is empty.`, type: 'success' }
        : { title: `Could not empty ${folder.displayName}`, description: res.message, type: 'error' }
    );
  };

  return (
    <button
      type="button"
      disabled={emptying}
      onClick={() => (confirming ? void handleEmpty() : setConfirming(true))}
      onBlur={() => setConfirming(false)}
      className={`${SETTINGS_BUTTON_CLASS} text-red-600 dark:text-red-400`}
    >
      <Trash2 className="w-3.5 h-3.5" />
      <span>{emptying ? 'Emptying…' : confirming ? 'Click again to delete' : 'Empty'}</span>
    </button>
  );
}

function SharedMailboxBlock({ mailbox }: { mailbox: SharedMailbox }) {
  const rows: { node: SharedFolderNode; depth: number }[] = [];
  const walk = (nodes: SharedFolderNode[], depth: number) => {
    for (const node of nodes) {
      rows.push({ node, depth });
      walk(node.children, depth + 1);
    }
  };
  walk(mailbox.children, 0);

  return (
    <div className="rounded-md border border-sky-200 bg-sky-50/60 dark:border-sky-900/70 dark:bg-sky-950/20">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-sky-200 dark:border-sky-900/70">
        <Users className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
        <span className="font-semibold text-neutral-800 dark:text-neutral-100 truncate">{mailbox.name}</span>
        <span className="ml-auto shrink-0 rounded-full bg-sky-100 px-2 py-0.5 text-[0.625rem] font-semibold text-sky-700 dark:bg-sky-900/60 dark:text-sky-300">
          {mailbox.access === 'read' ? 'Shared · Read only' : mailbox.access === 'write' ? 'Shared · Read & write' : 'Shared'}
        </span>
      </div>
      <div className="px-3 divide-y divide-sky-100 dark:divide-sky-900/40">
        {rows.length === 0 && <p className="py-2.5 text-neutral-500">No folders to show.</p>}
        {rows.map(({ node, depth }) => (
          <FolderRow key={node.folder.id} folder={node.folder} depth={depth} />
        ))}
      </div>
    </div>
  );
}

/** An account's own folders, then the mailboxes shared with it. */
function FolderList({ folders, accountId, canEmpty }: { folders: MailFolder[]; accountId: string; canEmpty: boolean }) {
  const { own, mailboxes } = useMemo(() => splitSharedFolders(folders), [folders]);
  if (folders.length === 0) return <p className="text-neutral-500">No folders to show.</p>;

  return (
    <div className="space-y-3">
      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {own.map((f) => (
          <FolderRow
            key={f.id}
            folder={f}
            action={
              canEmpty && (f.special === 'Trash' || f.special === 'Junk') && f.totalCount > 0 ? (
                <EmptyButton folder={f} accountId={accountId} />
              ) : undefined
            }
          />
        ))}
      </div>
      {mailboxes.length > 0 && (
        <div className="space-y-2">
          <p className="text-[0.625rem] font-semibold uppercase tracking-wider text-neutral-400">Shared with you</p>
          {mailboxes.map((mailbox) => (
            <SharedMailboxBlock key={mailbox.key} mailbox={mailbox} />
          ))}
        </div>
      )}
    </div>
  );
}

const Skeleton = () => <div className="h-16 rounded bg-neutral-100 dark:bg-neutral-800/60 animate-pulse" aria-busy="true" />;

function ActiveAccountFolders({ accountId }: { accountId: string }) {
  const { data: folders, isLoading } = useFolders(accountId);
  if (isLoading && !folders) return <Skeleton />;
  return <FolderList folders={folders ?? []} accountId={accountId} canEmpty />;
}

/** Another signed-in account's folders, read with its own session (only when it has one here). */
function OtherAccountFolders({ account }: { account: Account }) {
  const hasSession = Boolean(getTokenForAccount({ accountId: account.id }));
  const { data, isLoading, isError } = useQuery({
    queryKey: ['storage-folders', account.id],
    queryFn: () => getFolders(account.id, { asAccount: true }),
    enabled: hasSession && !account.requiresSignIn,
    staleTime: 60_000,
  });
  if (account.requiresSignIn || !hasSession) {
    return <p className="text-neutral-500">Sign in to {account.email} again to see its folders.</p>;
  }
  if (isLoading) return <Skeleton />;
  if (isError) return <p className="text-neutral-500">Its folders could not be loaded.</p>;
  // Emptying goes through this tab's account, so another account's folders are only listed.
  return <FolderList folders={data ?? []} accountId={account.id} canEmpty={false} />;
}

function AccountSection({ account, isActive }: { account: Account; isActive: boolean }) {
  const [open, setOpen] = useState(isActive);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-2 text-left cursor-pointer"
      >
        <ChevronRight className={cn('w-3.5 h-3.5 shrink-0 text-neutral-500 transition-transform duration-200', open && 'rotate-90')} />
        <span className="font-semibold text-neutral-900 dark:text-neutral-100 truncate">{account.email}</span>
        {isActive && (
          <span className="shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-[0.625rem] font-semibold text-accent-fg">This account</span>
        )}
      </button>
      {open && (
        <div className="mt-3 pl-5">
          {isActive ? <ActiveAccountFolders accountId={account.id} /> : <OtherAccountFolders account={account} />}
        </div>
      )}
    </div>
  );
}

/**
 * Message counts per folder, with Empty for Trash and Junk. One account: its
 * folders directly. Several: one section per account, this tab's open. Mailboxes
 * shared with an account are listed apart, marked as shared.
 */
export function FolderUsageCard({ accounts, activeAccountId }: { accounts: Account[]; activeAccountId: string }) {
  const ordered = [...accounts].sort((a, b) => Number(b.id === activeAccountId) - Number(a.id === activeAccountId));

  return (
    <SettingsCard title="Folders" icon={Folder} description="Emptying Trash or Junk deletes those messages for good.">
      {ordered.length <= 1 ? (
        <ActiveAccountFolders accountId={activeAccountId} />
      ) : (
        ordered.map((account) => (
          <AccountSection key={account.id} account={account} isActive={account.id === activeAccountId} />
        ))
      )}
    </SettingsCard>
  );
}
