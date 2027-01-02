import { apiClient } from '@/lib/api/client';
import { inSharedMailbox, isSharedFolder, type SharedMailbox } from '@/lib/sharedFolders';
import type { MailFolder } from '@/types';

/**
 * Rights of shared mailboxes the folder list came without (the server adds
 * MYRIGHTS only while it holds an open IMAP session), looked up once per
 * mailbox with GET /folders/:path/rights and kept for this page's life. A
 * share's role is the same on every folder of it, so one folder answers for all.
 */

const known = new Map<string, string>();
const asked = new Set<string>();
const keyOf = (accountId: string, mailboxKey: string) => `${accountId}|${mailboxKey}`;

export const accessOfRights = (raw: string): 'read' | 'write' => (/[wi]/i.test(raw) ? 'write' : 'read');

/** The folders with the rights looked up for their shared mailbox, where the server sent none. */
export function withKnownSharedRights(accountId: string, folders: MailFolder[]): MailFolder[] {
  const prefix = `${accountId}|`;
  const entries = [...known].filter(([key]) => key.startsWith(prefix));
  if (entries.length === 0) return folders;
  return folders.map((folder) => {
    if (folder.sharedRights || !isSharedFolder(folder)) return folder;
    const hit = entries.find(([key]) => inSharedMailbox(folder, key.slice(prefix.length)));
    return hit ? { ...folder, sharedRights: hit[1], sharedAccess: accessOfRights(hit[1]) } : folder;
  });
}

/** Looks up a shared mailbox's rights (once); true when they were found. */
export async function lookUpSharedRights(accountId: string, mailbox: SharedMailbox): Promise<boolean> {
  const key = keyOf(accountId, mailbox.key);
  if (known.has(key)) return true;
  if (asked.has(key)) return false;
  asked.add(key);
  const probe = mailbox.children[0]?.folder.fullName ?? mailbox.key;
  try {
    const res = await apiClient.get<{ result?: { rights?: { raw?: unknown } | null } }>(
      `/folders/${encodeURIComponent(probe)}/rights`
    );
    const raw = res?.result?.rights?.raw;
    if (typeof raw !== 'string') return false;
    known.set(key, raw);
    return true;
  } catch {
    return false;
  }
}

export function clearSharedRights(): void {
  known.clear();
  asked.clear();
}
