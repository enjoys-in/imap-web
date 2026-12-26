import { apiClient } from '../client';
import { normalizeMailboxes } from '@/lib/mailboxPayload';
import type { MailFolder, MailMessage, MailMessageMetadata } from '@/types';

/**
 * Reads for the All Inboxes view. Each call carries the token of the account
 * it reads, so other accounts are read without switching the tab's active
 * account (and its live-sync stream).
 */

function listOf<T>(data: unknown, nestedKey: string): T[] {
  const d = data as Record<string, unknown> | unknown[] | null;
  if (Array.isArray(d)) return d as T[];
  if (d && Array.isArray(d.result)) return d.result as T[];
  const nested = (d?.result as Record<string, unknown> | undefined)?.[nestedKey] ?? d?.[nestedKey];
  return Array.isArray(nested) ? (nested as T[]) : [];
}

/** The INBOX of the account that owns `token`, with its unread count. */
export async function fetchAccountInbox(token: string, accountId: string): Promise<MailFolder | null> {
  const data = await apiClient.get<unknown>('/fetch-mailboxes', { token });
  const folders = normalizeMailboxes(listOf<unknown>(data, 'mailboxes'), accountId);
  return (
    folders.find((f) => f.special === 'Inbox') ??
    folders.find((f) => f.fullName.toUpperCase() === 'INBOX') ??
    null
  );
}

function withoutBody(message: MailMessage, folderId: string): MailMessageMetadata {
  const meta: Partial<MailMessage> = { ...message, folderId };
  delete meta.bodyHtml;
  delete meta.bodyText;
  return meta as MailMessageMetadata;
}

/** One page of INBOX message metadata for the account that owns `token`, newest first. */
export async function fetchAccountInboxPage(
  token: string,
  inbox: Pick<MailFolder, 'id' | 'fullName'>,
  page: number,
  limit: number
): Promise<MailMessageMetadata[]> {
  const query = new URLSearchParams({ folder: inbox.fullName, page: String(page), limit: String(limit) });
  const data = await apiClient.get<unknown>(`/fetch-emails?${query.toString()}`, { token });
  return listOf<MailMessage>(data, 'emails')
    .map((message) => withoutBody(message, inbox.id))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}
