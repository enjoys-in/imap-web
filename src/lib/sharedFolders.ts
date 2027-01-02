import type { MailFolder, SpecialFolder } from '@/types';

/** The shared namespace's root ("Shared/<address>/<folder>"). */
const SHARED_ROOT = 'Shared';

export interface SharedFolderNode {
  folder: MailFolder;
  /** The folder's role, read from its name: a shared Sent keeps no role of this account's. */
  role: SpecialFolder;
  children: SharedFolderNode[];
}

export interface SharedMailbox {
  /** Full path of the mailbox, "Shared/<address>". */
  key: string;
  /** The mailbox's address as the server names it. */
  name: string;
  children: SharedFolderNode[];
  unreadCount: number;
  /** "write" when any of its folders may be written, "read" when only read; unset when the server sent no rights. */
  access?: 'read' | 'write';
}

/** Whether a folder is the shared mailbox `mailboxKey` ("Shared/<address>") or inside it. */
export function inSharedMailbox(folder: MailFolder, mailboxKey: string): boolean {
  return folder.fullName === mailboxKey || folder.fullName.startsWith(`${mailboxKey}${delimiterOf(folder)}`);
}

/** The shared mailbox a shared folder belongs to, among `mailboxes`. */
export function sharedMailboxOf(folder: MailFolder, mailboxes: SharedMailbox[]): SharedMailbox | undefined {
  return mailboxes.find((m) => inSharedMailbox(folder, m.key));
}

export function isSharedFolder(folder: MailFolder): boolean {
  return (
    Boolean(folder.shared) ||
    folder.fullName === SHARED_ROOT ||
    folder.fullName.startsWith(`${SHARED_ROOT}/`)
  );
}

const ROLE_NAMES: [SpecialFolder, string[]][] = [
  ['Inbox', ['inbox']],
  ['Sent', ['sent', 'sent items', 'sent messages', 'sent mail']],
  ['Drafts', ['drafts', 'draft']],
  ['Archive', ['archive', 'archives']],
  ['Junk', ['spam', 'junk', 'junk email', 'junk mail']],
  ['Trash', ['deleted', 'trash', 'deleted items', 'deleted messages', 'bin']],
];

const ROLE_ORDER: SpecialFolder[] = ROLE_NAMES.map(([role]) => role);

/** A shared folder's role, read from its name. */
export function roleOf(name: string): SpecialFolder {
  const lower = name.trim().toLowerCase();
  return ROLE_NAMES.find(([, names]) => names.includes(lower))?.[0] ?? 'Custom';
}

/** The path's delimiter, read from where the parent's path ends. */
function delimiterOf(folder: MailFolder): string {
  const parent = folder.parentFullName;
  if (parent && folder.fullName.startsWith(parent) && folder.fullName.length > parent.length) {
    return folder.fullName.charAt(parent.length);
  }
  return '/';
}

function sortNodes(nodes: SharedFolderNode[]): SharedFolderNode[] {
  const rank = (node: SharedFolderNode) => {
    const at = ROLE_ORDER.indexOf(node.role);
    return at === -1 ? ROLE_ORDER.length : at;
  };
  nodes.sort((a, b) => rank(a) - rank(b) || a.folder.displayName.localeCompare(b.folder.displayName));
  for (const node of nodes) sortNodes(node.children);
  return nodes;
}

const sumUnread = (nodes: SharedFolderNode[]): number =>
  nodes.reduce((total, node) => total + (node.folder.unreadCount || 0) + sumUnread(node.children), 0);

/**
 * Splits an account's folders into its own and the shared mailboxes it can open,
 * each shared mailbox with its folders as a tree. The namespace root ("Shared")
 * and each mailbox's own entry ("Shared/<address>") are containers, not folders.
 */
export function splitSharedFolders(folders: MailFolder[]): { own: MailFolder[]; mailboxes: SharedMailbox[] } {
  const own: MailFolder[] = [];
  const mailboxes = new Map<string, SharedMailbox>();
  const nodes = new Map<string, SharedFolderNode>();
  const pending: { node: SharedFolderNode; mailbox: SharedMailbox }[] = [];

  for (const folder of folders) {
    if (!isSharedFolder(folder)) {
      own.push(folder);
      continue;
    }
    const segments = folder.fullName.split(delimiterOf(folder));
    if (segments.length < 2) continue;
    const delimiter = delimiterOf(folder);
    const key = segments.slice(0, 2).join(delimiter);
    let mailbox = mailboxes.get(key);
    if (!mailbox) {
      mailbox = { key, name: segments[1], children: [], unreadCount: 0 };
      mailboxes.set(key, mailbox);
    }
    if (folder.sharedAccess && mailbox.access !== 'write') mailbox.access = folder.sharedAccess;
    if (segments.length === 2) {
      mailbox.name = folder.displayName || mailbox.name;
      continue;
    }
    const node: SharedFolderNode = { folder, role: roleOf(folder.displayName), children: [] };
    nodes.set(folder.fullName, node);
    pending.push({ node, mailbox });
  }

  for (const { node, mailbox } of pending) {
    const parent = node.folder.parentFullName ? nodes.get(node.folder.parentFullName) : undefined;
    (parent ? parent.children : mailbox.children).push(node);
  }

  const list = Array.from(mailboxes.values());
  for (const mailbox of list) {
    sortNodes(mailbox.children);
    mailbox.unreadCount = sumUnread(mailbox.children);
  }
  list.sort((a, b) => a.name.localeCompare(b.name));
  return { own, mailboxes: list };
}

/** The shared mailboxes' folders in tree order, without their containers. */
export function flattenSharedFolders(mailboxes: SharedMailbox[]): MailFolder[] {
  const out: MailFolder[] = [];
  const walk = (nodes: SharedFolderNode[]) => {
    for (const node of nodes) {
      out.push(node.folder);
      walk(node.children);
    }
  };
  for (const mailbox of mailboxes) walk(mailbox.children);
  return out;
}
