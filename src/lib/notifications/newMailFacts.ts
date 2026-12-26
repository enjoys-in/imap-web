import { emailsApi } from '@/lib/api';
import type { MailboxChangeMessage } from '@/lib/api/handlers/stream';
import { getCachedEmails } from '@/lib/idb/mailCacheDb';
import type { MailMessageMetadata } from '@/types';
import { isHighPriority, parseHeaderBlock, type NewMailFacts } from './mailAudience';

const HEADER_KEYS = ['from', 'to', 'cc', 'importance', 'priority', 'x-priority', 'x-msmail-priority'];

async function readHeaders(path: string, uid: number): Promise<Record<string, string> | null> {
  try {
    const result = (await emailsApi.fetchHeaders(path, uid, HEADER_KEYS)) as { headers?: string | null } | null;
    return result?.headers ? parseHeaderBlock(result.headers) : null;
  } catch {
    return null;
  }
}

function toFacts(
  message: MailboxChangeMessage,
  headers: Record<string, string> | null,
  cached: MailMessageMetadata | undefined
): NewMailFacts {
  const cachedFrom = cached ? `${cached.fromName} <${cached.fromAddress}>` : '';
  return {
    uid: message.uid,
    from: headers?.from || cachedFrom || message.from || '',
    to: headers?.to ?? cached?.to ?? '',
    cc: headers?.cc ?? cached?.cc ?? '',
    subject: message.subject || cached?.subject || '',
    preview: cached?.preview || '',
    highPriority: headers ? isHighPriority(headers) : false,
    unknown: !headers,
  };
}

/**
 * Looks up recipients and priority of new arrivals: headers from the server,
 * plus the cached preview when the folder list has already been refreshed.
 */
export async function loadNewMailFacts(
  path: string,
  messages: readonly MailboxChangeMessage[],
  folderId?: string
): Promise<NewMailFacts[]> {
  if (messages.length === 0) return [];
  const cached = folderId ? await getCachedEmails(folderId) : [];
  const byUid = new Map(cached.map((m) => [m.uid, m]));
  return Promise.all(
    messages.map(async (message) => toFacts(message, await readHeaders(path, message.uid), byUid.get(message.uid)))
  );
}
