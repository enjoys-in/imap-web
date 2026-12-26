import type { MailMessageMetadata } from '@/types';

/** `#all-inboxes` in /mail/u/N/ opens the All Inboxes view. */
export const UNIFIED_INBOX_HASH = 'all-inboxes';

export function isUnifiedInboxHash(hash: string): boolean {
  return hash.replace(/^#\/?/, '').split('/')[0] === UNIFIED_INBOX_HASH;
}

export interface UnifiedMessage extends MailMessageMetadata {
  /** Lower-cased address of the account the message belongs to. */
  accountEmail: string;
  /** That account's /mail/u/N index. */
  accountIndex: number;
  /** Unique across accounts (message ids are per folder, not global). */
  rowKey: string;
}

export interface UnifiedSlice {
  messages: UnifiedMessage[];
  hasMore: boolean;
}

const time = (m: Pick<MailMessageMetadata, 'date'>) => new Date(m.date).getTime() || 0;

/**
 * Merges every account's loaded INBOX pages newest first.
 *
 * An account with older pages still unloaded may have messages newer than
 * another account's oldest loaded one, so rows older than the newest such
 * "edge" are held back until "Load older" fetches the next pages. Without
 * that, one busy account's page 1 could end above a quiet account's page 3.
 */
export function mergeUnifiedInbox(slices: UnifiedSlice[]): { rows: UnifiedMessage[]; heldBack: number } {
  let edge = Number.NEGATIVE_INFINITY;
  for (const slice of slices) {
    if (!slice.hasMore || slice.messages.length === 0) continue;
    const oldest = Math.min(...slice.messages.map(time));
    edge = Math.max(edge, oldest);
  }
  const all = slices.flatMap((s) => s.messages).sort((a, b) => time(b) - time(a));
  const rows = all.filter((m) => time(m) >= edge);
  return { rows, heldBack: all.length - rows.length };
}

const ACCOUNT_COLORS = [
  'bg-sky-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-violet-500',
  'bg-teal-500',
  'bg-orange-500',
  'bg-fuchsia-500',
] as const;

/** A stable colour chip class for the account at /mail/u/`index`. */
export function accountColorClass(index: number): string {
  return ACCOUNT_COLORS[((index % ACCOUNT_COLORS.length) + ACCOUNT_COLORS.length) % ACCOUNT_COLORS.length];
}
