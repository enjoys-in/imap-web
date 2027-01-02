import { useVerifiedSendersStore } from '@/stores/useVerifiedSendersStore';
import { apiClient } from '../client';
import { MailFolder, MailMessage, MailMessageMetadata, MessageBody, OutgoingAttachment, ThreadConversation } from '@/types';
import { toFolderPath, getRegisteredFolder, findRegisteredSpecialFolder, findRegisteredFolderByPath } from '@/lib/folders';
import { flagBody, folderQuery, mutate, toUids, transferBody, withQuery, type MutationResult } from './messageRequest';
import {
  getCachedEmailBody,
  saveCachedEmailBody,
  getCachedEmailById,
  getCachedThread,
} from '@/lib/idb/mailCacheDb';
import { fetchAttachmentBlob } from '@/lib/offline/attachmentCache';
import { attachmentRequestInit, attachmentUrl } from '@/lib/attachments/attachmentRequest';

export { getMessageSource, decodeMessageSource } from './messageSource';

export interface SendEmailPayload {
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  subject: string;
  bodyHtml?: string;
  bodyText?: string;
  attachments?: OutgoingAttachment[];
  /** Message-ID header of the message replied to (In-Reply-To). */
  replyToMessageId?: string;
  /** References chain of the message replied to. */
  references?: string;
  /**
   * The original being replied to or forwarded: the server reads its
   * Message-ID/References itself and flags it \Answered or $Forwarded.
   * replyToMessageId/references above stay as the fallback.
   */
  replyTo?: { folder: string; uid: number; kind: 'reply' | 'forward' };
  /** UID of the draft this was written from; the server deletes it once sent. */
  draftUid?: number;
  /** A mailbox shared with the account, to send as (needs Send As on it). */
  from?: string;
}

export interface DraftPayload {
  replyToMessageId?: string;
  references?: string;
  id?: string;
  to?: string;
  cc?: string;
  bcc?: string;
  subject?: string;
  bodyHtml?: string;
  bodyText?: string;
  attachments?: OutgoingAttachment[];
}

export interface EmailSearchQuery {
  from?: string;
  to?: string;
  subject?: string;
  body?: string;
  seen?: boolean;
  flagged?: boolean;
  since?: string;
  before?: string;
  [key: string]: any;
}

/** Server-side sort for a listing (RFC 5256 SORT where the server has it). */
export type ServerSortField = 'date' | 'arrival' | 'from' | 'subject' | 'size' | 'to';

export async function getEmailsMetadata(
  folder: Pick<MailFolder, 'id' | 'fullName'>,
  accountId?: string,
  page = 1,
  limit = 25,
  options: { stored?: boolean; sort?: ServerSortField; order?: 'asc' | 'desc' } = {}
): Promise<MailMessageMetadata[]> {
  const sorted = Boolean(options.sort && !(options.sort === 'date' && options.order !== 'asc'));
  const url = `/fetch-emails?folder=${encodeURIComponent(folder.fullName)}&page=${page}&limit=${limit}${
    accountId ? `&accountId=${encodeURIComponent(accountId)}` : ''
  }${options.stored ? '&source=stored' : ''}${
    sorted ? `&sort=${options.sort}&order=${options.order ?? 'desc'}` : ''
  }`;
  const data = await apiClient.get<any>(url);
  const rawList: MailMessage[] = Array.isArray(data?.result)
    ? data.result
    : Array.isArray(data)
    ? data
    : data?.result?.emails || data?.emails || [];

  const list: MailMessageMetadata[] = rawList.map(({ bodyHtml, bodyText, ...meta }) => ({
    ...meta,
    folderId: folder.id,
  }));
  // A server-sorted page is already in the requested order.
  return sorted ? list : list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

/**
 * Fetch full email message objects.
 */
export async function getEmails(
  folderId: string,
  page = 1,
  limit = 50
): Promise<MailMessage[]> {
  const folder = encodeURIComponent(toFolderPath(folderId) ?? folderId);
  const url = `/emails?folder=${folder}&page=${page}&limit=${limit}`;
  const data = await apiClient.get<any>(url);
  const rawList: MailMessage[] = Array.isArray(data?.result)
    ? data.result
    : Array.isArray(data)
    ? data
    : data?.result?.emails || data?.emails || [];
  return rawList;
}

async function findOnServer(messageId: string, folderId: string): Promise<MailMessageMetadata | null> {
  const uid = serverUidOf(messageId);
  if (!uid) return null;
  const { emails } = await searchEmails({ uid: String(uid) }, folderId);
  return emails.find((email) => email.id === messageId) ?? null;
}

export async function getEmailById(messageId: string, folderId?: string): Promise<MailMessage | null> {
  const meta =
    (await getCachedEmailById(messageId, folderId)) ?? (folderId ? await findOnServer(messageId, folderId) : null);
  if (!meta) return null;
  const body = await getCachedEmailBody(meta.folderId, messageId);
  return { ...meta, bodyHtml: body?.bodyHtml, bodyText: body?.bodyText };
}

export async function getThreadMessages(threadId: string): Promise<MailMessage[]> {
  const matches = await getCachedThread(threadId);
  return matches.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

export interface ServerConversation {
  /** How the server threaded it: native thread ids, RFC 5256, or headers. */
  source: string;
  /** Every message of the conversation (its folder and Sent), oldest first, without bodies. */
  messages: MailMessageMetadata[];
}

/**
 * The whole conversation `email` belongs to, from GET /threads/:uid. Returns
 * null when the message has no server uid or the server cannot be reached.
 */
export async function getServerConversation(
  email: Pick<MailMessageMetadata, 'id' | 'uid' | 'folderId' | 'accountId'>,
  includeSent = true
): Promise<ServerConversation | null> {
  const uid = Number(email.uid) || Number(String(email.id).replace(/^msg-/, ''));
  const path = toFolderPath(email.folderId);
  if (!Number.isInteger(uid) || uid <= 0 || !path) return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  try {
    type RawThreadMessage = MailMessage & { folder?: string };
    const data = await apiClient.get<{ result?: { source?: string; messages?: RawThreadMessage[] } }>(
      `/threads/${uid}?folder=${encodeURIComponent(path)}&includeSent=${includeSent ? 'true' : 'false'}`
    );
    const result = data?.result;
    const raw = Array.isArray(result?.messages) ? result.messages : [];
    if (raw.length === 0) return null;
    // Bodies are loaded lazily per message, so the listing keeps metadata only.
    const messages: MailMessageMetadata[] = raw.map((message) => {
      const { folder, ...withBody } = message;
      const meta: MailMessageMetadata = { ...withBody };
      delete (meta as Partial<MailMessage>).bodyHtml;
      delete (meta as Partial<MailMessage>).bodyText;
      const accountId = meta.accountId || email.accountId;
      const registered = folder ? findRegisteredFolderByPath(String(folder), accountId) : undefined;
      return { ...meta, accountId, folderId: registered?.id ?? (folder === path ? email.folderId : meta.folderId) };
    });
    return { source: String(result?.source ?? 'headers'), messages };
  } catch {
    return null;
  }
}

/**
 * Fetch threaded conversation structure.
 */
export async function getEmailConversation(
  threadIdOrMailId: string
): Promise<ThreadConversation | null> {
  const root = await getEmailById(threadIdOrMailId);
  const threadId = root?.threadId || threadIdOrMailId;
  const messages = await getThreadMessages(threadId);
  const first = messages[0] || root;
  if (!first) return null;

  return {
    threadId,
    subject: first.subject,
    totalMessages: messages.length,
    unreadCount: messages.filter((m) => !m.isRead).length,
    messages,
    rootMessageId: first.id,
    lastActivityDate: messages[messages.length - 1]?.date || first.date,
  };
}

export async function getEmailBody(
  messageId: string,
  folderId?: string,
  options: { withHeaders?: boolean } = {}
): Promise<MessageBody> {
  const cacheFolder = folderId ?? '';
  const cached = await getCachedEmailBody(cacheFolder, messageId);
  const usable = cached && (cached.bodyHtml || cached.bodyText) ? cached : null;
  if (usable && (usable.headers || !options.withHeaders)) return usable;

  const uid = messageId.startsWith('msg-') ? messageId.replace('msg-', '') : messageId;
  const path = toFolderPath(folderId);
  const folderParam = path ? `&folder=${encodeURIComponent(path)}` : '';
  const data = await apiClient
    .get<MessageBody & { result?: MessageBody }>(`/fetch-email-body?uid=${uid}${folderParam}`)
    .catch((error: unknown) => {
      if (usable) return usable as MessageBody & { result?: MessageBody };
      throw error;
    });
  const body = data?.result || data;

  const result: MessageBody = {
    bodyHtml: body?.bodyHtml || '',
    bodyText: body?.bodyText || '',
    attachments: body?.attachments || [],
    headers: body?.headers,
    dmarcVerified: body?.dmarcVerified === true,
  };

  saveCachedEmailBody(cacheFolder, messageId, result);
  if (folderId && body?.dmarcVerified !== undefined) {
    useVerifiedSendersStore.getState().record(folderId, messageId, result.dmarcVerified === true);
  }
  return result;
}

/**
 * Fetch list of unseen emails across mailboxes.
 */
export async function getUnseenEmails(): Promise<any[]> {
  try {
    const data = await apiClient.get<any>('/fetch-unseen');
    return data?.result || data || [];
  } catch {
    return [];
  }
}

/**
 * Send an email message via SMTP.
 */
export async function sendEmail(
  payload: SendEmailPayload,
  /** The signed-in account that sends it (`acc-<id>`); default: the active one. */
  accountId?: string
): Promise<{ success: boolean; message: string; result?: any; id?: string; messageId?: string }> {
  try {
    const res = await apiClient.post<any>('/send-email', payload, accountId ? { accountId } : undefined);
    const result = res?.result || res;
    return {
      success: res?.success ?? true,
      message: res?.message || 'Email sent successfully',
      result,
      id: result?.messageId || result?.id || res?.messageId || `sent-${Date.now()}`,
      messageId: result?.messageId || result?.id || res?.messageId,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Failed to send email',
      id: `sent-${Date.now()}`,
    };
  }
}

/** UID of a server draft id (`msg-123`), or undefined for a local one. */
const serverUidOf = (id?: string): number | undefined => {
  const uid = Number(String(id ?? '').replace(/^msg-/, ''));
  return id?.startsWith('msg-') && Number.isInteger(uid) && uid > 0 ? uid : undefined;
};

/**
 * Save a draft to the Drafts folder. The server composes it (HTML and
 * attachments kept) and, when `payload.id` is a saved draft, replaces that
 * version in place, so autosave never leaves old copies behind.
 */
export async function saveDraft(payload: DraftPayload): Promise<{ id: string }> {
  const body = {
    to: payload.to,
    cc: payload.cc,
    bcc: payload.bcc,
    subject: payload.subject,
    bodyText: payload.bodyText,
    bodyHtml: payload.bodyHtml,
    attachments: payload.attachments,
    replyToMessageId: payload.replyToMessageId,
    references: payload.references,
  };
  const previous = serverUidOf(payload.id);
  try {
    const res = previous
      ? await apiClient
          .put<any>(`/drafts/${previous}`, body)
          // The old version may already be gone (sent or deleted elsewhere).
          .catch(() => apiClient.post<any>('/drafts', body))
      : await apiClient.post<any>('/drafts', body);
    const uid = res?.result?.uid;
    // Without UIDPLUS the server cannot report the new UID: keep a local id so
    // the next save creates a draft instead of replacing a removed one.
    return { id: uid ? `msg-${uid}` : `draft-${Date.now()}` };
  } catch {
    return { id: payload.id || `draft-${Date.now()}` };
  }
}

/**
 * Append raw message to a specific mailbox.
 */
export async function appendMessage(
  mailbox: string,
  rawMessage: string,
  flags?: string[]
): Promise<any> {
  return apiClient.post('/append-message', { mailbox, rawMessage, flags });
}

export const moveEmail = (messageId: string, targetFolderId: string, currentFolder = 'INBOX'): Promise<MutationResult | null> =>
  bulkMoveEmails([messageId], targetFolderId, currentFolder);

export const bulkMoveEmails = (
  messageIds: readonly string[],
  targetFolderId: string,
  currentFolder = 'INBOX'
): Promise<MutationResult | null> =>
  mutate(() => apiClient.patch('/move-email', transferBody(messageIds, targetFolderId, currentFolder)));

export const copyEmail = (messageId: string, targetFolderId: string, currentFolder = 'INBOX'): Promise<MutationResult | null> =>
  mutate(() => apiClient.patch('/copy-email', transferBody([messageId], targetFolderId, currentFolder)));

export interface DeleteOptions {
  /** Delete for good instead of moving to Trash. */
  permanent?: boolean;
}

/** Drafts are housekeeping (autosave versions, sent or discarded drafts): never fill Trash with them. */
function isDraftsFolder(folder?: string): boolean {
  if (!folder) return false;
  const drafts = findRegisteredSpecialFolder('Drafts');
  return Boolean(drafts) && (folder === drafts?.id || folder === drafts?.fullName);
}

/**
 * Delete messages. The server moves them to Trash unless they are already in
 * Trash, the account has no Trash folder, or `permanent` is set.
 */
export const bulkDeleteEmails = (
  messageIds: readonly string[],
  folder?: string,
  options: DeleteOptions = {}
): Promise<MutationResult | null> =>
  mutate(() =>
    apiClient.delete(
      withQuery(
        '/delete-email',
        folderQuery(folder),
        options.permanent || isDraftsFolder(folder) ? 'permanent=true' : ''
      ),
      { body: JSON.stringify({ uids: toUids(messageIds) }) }
    )
  );

export const deleteEmail = (
  messageId: string,
  folder?: string,
  options?: DeleteOptions
): Promise<MutationResult | null> => bulkDeleteEmails([messageId], folder, options);

const patchFlag = (flag: string, messageIds: readonly string[], folder?: string): Promise<MutationResult | null> =>
  mutate(() =>
    apiClient.patch(withQuery('/handle-flags', `flag=${flag}`, folderQuery(folder)), {
      uids: toUids(messageIds),
    })
  );

export const markAsRead = (messageId: string, isRead: boolean, folder?: string): Promise<MutationResult | null> =>
  patchFlag(isRead ? 'mark_as_read' : 'mark_as_unread', [messageId], folder);

export const bulkMarkAsRead = (messageIds: readonly string[], isRead: boolean, folder?: string): Promise<MutationResult | null> =>
  patchFlag(isRead ? 'mark_as_read' : 'mark_as_unread', messageIds, folder);

export const markAllAsRead = (folder: string): Promise<MutationResult | null> => patchFlag('mark_all_as_read', [], folder);

export const toggleFlag = (messageId: string, isFlagged: boolean, folder?: string): Promise<MutationResult | null> =>
  patchFlag(isFlagged ? 'flag' : 'unflag', [messageId], folder);

export const bulkToggleFlag = (messageIds: readonly string[], isFlagged: boolean, folder?: string): Promise<MutationResult | null> =>
  patchFlag(isFlagged ? 'flag' : 'unflag', messageIds, folder);

export const handleCustomFlags = (
  messageIds: readonly string[],
  addFlags?: string[],
  removeFlags?: string[],
  folder?: string
): Promise<MutationResult | null> =>
  mutate(() => apiClient.patch('/custom-flags', flagBody(messageIds, folder, addFlags, removeFlags)));

/**
 * Search emails by IMAP search criteria or structured query string.
 * Supports: from:, to:, subject:, body:, has:attachment, file:, is:unread, is:flagged
 */
interface SearchResponse {
  emails?: (MailMessageMetadata & { folder?: string })[];
  totalCount?: number;
  folders?: string[];
  failedFolders?: string[];
}

const postSearch = async (payload: Record<string, unknown>, signal?: AbortSignal): Promise<SearchResponse> => {
  const data = await apiClient.post<{ result?: SearchResponse }>('/search-emails', payload, { signal });
  return data?.result ?? {};
};

export async function searchEmails(
  query: string | EmailSearchQuery,
  folder = 'INBOX',
  signal?: AbortSignal
): Promise<{ emails: MailMessageMetadata[]; totalCount: number }> {
  try {
    const folderPath = toFolderPath(folder) ?? folder;
    const payload = typeof query === 'string' ? { q: query, folder: folderPath } : { query, folder: folderPath };
    const { emails = [], totalCount } = await postSearch(payload, signal);
    const searched = getRegisteredFolder(folder);
    return {
      emails: searched ? emails.map((e) => ({ ...e, folderId: searched.id })) : emails,
      totalCount: totalCount ?? emails.length,
    };
  } catch (error) {
    if (signal?.aborted) throw error;
    return { emails: [], totalCount: 0 };
  }
}

const LEGACY_PARALLEL_SEARCHES = 3;

export async function searchFolders(
  query: string,
  folderIds: string[],
  signal: AbortSignal
): Promise<MailMessageMetadata[]> {
  if (folderIds.length < 2) return (await searchEmails(query, folderIds[0], signal)).emails;

  const idByPath = new Map(folderIds.map((id) => [toFolderPath(id) ?? id, id]));
  const folders = [...idByPath.keys()];
  const { emails = [], folders: searched } = await postSearch({ q: query, folder: folders[0], folders }, signal);
  if (searched) {
    return emails.map(({ folder, ...email }) => ({ ...email, folderId: idByPath.get(folder ?? '') ?? email.folderId }));
  }

  const found: MailMessageMetadata[] = emails.map((email) => ({ ...email, folderId: folderIds[0] }));
  const remaining = folderIds.slice(1);
  while (remaining.length > 0) {
    const batch = remaining.splice(0, LEGACY_PARALLEL_SEARCHES);
    const results = await Promise.all(batch.map((id) => searchEmails(query, id, signal)));
    found.push(...results.flatMap((result) => result.emails));
  }
  return found;
}

/**
 * Fetch specific headers for a message.
 */
export async function fetchHeaders(
  folder: string,
  uid: string | number,
  keys?: string[]
): Promise<any> {
  const cleanUid = typeof uid === 'string' && uid.startsWith('msg-') ? uid.replace('msg-', '') : uid;
  const keysParam = keys ? `&keys=${encodeURIComponent(keys.join(','))}` : '';
  const url = `/fetch-headers?folder=${encodeURIComponent(toFolderPath(folder) ?? folder)}&uid=${cleanUid}${keysParam}`;
  const data = await apiClient.get<any>(url);
  return data?.result || data;
}

/**
 * Download a MIME attachment part as raw binary Blob. `onProgress` receives the
 * bytes received so far; `signal` cancels the request.
 */
export async function downloadAttachment(
  folder: string,
  uid: string | number,
  part: string,
  options: { onProgress?: (received: number) => void; signal?: AbortSignal } = {}
): Promise<Blob> {
  const ref = { folder, uid, part };
  return fetchAttachmentBlob(attachmentUrl(ref), attachmentRequestInit(options.signal), options.onProgress);
}
