import type { MailMessageMetadata } from '@/types';

/**
 * Client-side conversation grouping (Gmail / Outlook "conversation view").
 *
 * Mirrors imap-api's `byHeaders` threading: messages are linked when one's
 * Message-ID appears in another's In-Reply-To or References (also through a
 * parent that is not loaded), when they share a native server thread id
 * (`thr-…`), and — only for replies that carry no linking headers — by the
 * same base subject ("Re: Foo" joins "Foo").
 */

type ThreadableMessage = Pick<
  MailMessageMetadata,
  'id' | 'folderId' | 'accountId' | 'date' | 'subject' | 'isRead' | 'isFlagged' | 'hasAttachments' | 'fromName' | 'fromAddress'
> &
  Partial<Pick<MailMessageMetadata, 'threadId' | 'messageIdHeader' | 'inReplyTo' | 'references'>>;

export interface ConversationParticipant {
  name: string;
  address: string;
}

export interface Conversation<T extends ThreadableMessage = MailMessageMetadata> {
  key: string;
  /** Oldest first. */
  members: T[];
  /** Newest message; the row shown in the list. */
  latest: T;
  count: number;
  unreadCount: number;
  isFlagged: boolean;
  hasAttachments: boolean;
  /** Senders in order of first appearance. */
  participants: ConversationParticipant[];
}

const REPLY_PREFIX = /^\s*(?:(?:re|aw|sv|vs|antw|ref|odp|r|fw|fwd|wg|tr|rv)(?:\[\d+\])?\s*:\s*)+/i;
const LIST_TAG = /^\s*\[[^\]]{1,40}\]\s*/;
const MESSAGE_ID = /<[^<>\s]+>/g;

/** Subject with reply/forward prefixes and a leading [list] tag removed. */
export function baseSubject(subject: string | undefined | null): string {
  let value = String(subject ?? '');
  for (let i = 0; i < 5; i++) {
    const next = value.replace(LIST_TAG, '').replace(REPLY_PREFIX, '');
    if (next === value) break;
    value = next;
  }
  return value.replace(/\s+/g, ' ').trim().toLowerCase();
}

function isReplySubject(subject: string | undefined | null): boolean {
  return REPLY_PREFIX.test(String(subject ?? '').replace(LIST_TAG, ''));
}

function normalizeId(id: string): string {
  return id.trim().replace(/^<|>$/g, '').toLowerCase();
}

/** Message-IDs from a header value: a string ("<a> <b>") or an array. */
function idList(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.flatMap(idList);
  const text = String(value);
  const bracketed = text.match(MESSAGE_ID);
  if (bracketed) return bracketed.map(normalizeId);
  return text.split(/[\s,]+/).filter((part) => part.includes('@')).map(normalizeId);
}

/** Reads camelCase fields and the raw snake_case keys list payloads keep. */
function headersOf(message: ThreadableMessage) {
  const raw = message as unknown as Record<string, unknown>;
  const own = idList(message.messageIdHeader ?? raw.message_id)[0] ?? null;
  const inReplyTo = idList(message.inReplyTo ?? raw.in_reply_to);
  const references = idList(message.references ?? raw.references);
  return { own, parents: [...references, ...inReplyTo] };
}

function dateOf(message: ThreadableMessage): number {
  const time = new Date(message.date).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function messageKey(message: ThreadableMessage): string {
  return `${message.folderId}\u0000${message.id}`;
}

class UnionFind {
  private readonly parent = new Map<string, string>();

  find(key: string): string {
    let root = this.parent.get(key) ?? key;
    if (root !== key) {
      root = this.find(root);
      this.parent.set(key, root);
    }
    return root;
  }

  union(a: string, b: string): void {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA !== rootB) this.parent.set(rootB, rootA);
  }
}

function linkMessages<T extends ThreadableMessage>(messages: readonly T[]): UnionFind {
  const links = new UnionFind();
  const unlinked = new Set<string>();

  for (const message of messages) {
    const self = `msg:${messageKey(message)}`;
    const { own, parents } = headersOf(message);
    for (const id of own ? [own, ...parents] : parents) links.union(self, `id:${id}`);
    // Native server conversations and locally composed replies share a thread id.
    const threadId = message.threadId;
    if (threadId && (threadId.startsWith('thr-') || threadId.startsWith('thread-'))) {
      links.union(self, `tid:${threadId}`);
    }
    if (parents.length === 0) unlinked.add(self);
  }

  // Subject fallback, only for replies that carry no threading headers.
  const subjectRoot = new Map<string, string>();
  const ordered = [...messages].sort((a, b) => dateOf(a) - dateOf(b));
  for (const message of ordered) {
    const subject = baseSubject(message.subject);
    if (!subject) continue;
    const self = `msg:${messageKey(message)}`;
    const key = `${message.accountId}\u0000${subject}`;
    const existing = subjectRoot.get(key);
    if (existing && unlinked.has(self) && isReplySubject(message.subject)) {
      links.union(existing, self);
    }
    if (!existing) subjectRoot.set(key, self);
  }
  return links;
}

function summarize<T extends ThreadableMessage>(key: string, group: T[]): Conversation<T> {
  const members = [...group].sort((a, b) => dateOf(a) - dateOf(b));
  const participants: ConversationParticipant[] = [];
  const seen = new Set<string>();
  for (const message of members) {
    const address = (message.fromAddress || '').toLowerCase();
    const id = address || message.fromName;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    participants.push({ name: message.fromName || message.fromAddress, address });
  }
  return {
    key,
    members,
    latest: members[members.length - 1],
    count: members.length,
    unreadCount: members.filter((m) => !m.isRead).length,
    isFlagged: members.some((m) => m.isFlagged),
    hasAttachments: members.some((m) => m.hasAttachments),
    participants,
  };
}

/**
 * Groups messages into conversations. Conversations keep the order in which
 * their first member appears in `messages`, so a date-sorted list stays
 * sorted by latest activity.
 */
export function groupConversations<T extends ThreadableMessage>(messages: readonly T[]): Conversation<T>[] {
  const links = linkMessages(messages);
  const groups = new Map<string, T[]>();
  for (const message of messages) {
    const root = links.find(`msg:${messageKey(message)}`);
    const group = groups.get(root);
    if (group) group.push(message);
    else groups.set(root, [message]);
  }
  return [...groups.entries()].map(([root, group]) => summarize(root, group));
}

/** Every loaded message in the same conversation as `target` (including it), oldest first. */
export function findConversationMembers<T extends ThreadableMessage>(target: T, pool: readonly T[]): T[] {
  const candidates = pool.some((m) => m.id === target.id && m.folderId === target.folderId)
    ? pool
    : [...pool, target];
  const links = linkMessages(candidates);
  const root = links.find(`msg:${messageKey(target)}`);
  return candidates
    .filter((m) => links.find(`msg:${messageKey(m)}`) === root)
    .sort((a, b) => dateOf(a) - dateOf(b));
}

/** "Alice, Bob, me" — first names when there are several senders. */
export function formatParticipants(
  participants: readonly ConversationParticipant[],
  myEmails: readonly string[] = [],
  max = 3
): string {
  const mine = new Set(myEmails.map((e) => e.toLowerCase()));
  const labels = participants.map((p) => {
    if (p.address && mine.has(p.address)) return 'me';
    const name = p.name || p.address;
    if (participants.length === 1) return name;
    return name.includes('@') ? name.split('@')[0] : name.split(/\s+/)[0];
  });
  const unique = labels.filter((label, i) => labels.indexOf(label) === i);
  if (unique.length <= max) return unique.join(', ');
  return `${unique.slice(0, 1).join('')} … ${unique.slice(-(max - 1)).join(', ')}`;
}
