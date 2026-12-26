import { apiClient } from '../client';

export interface ServerThreadSummary {
  threadId: string;
  subject: string;
  messageCount: number;
  unreadCount: number;
  isFlagged: boolean;
  hasAttachments: boolean;
  participants: string[];
  firstDate: string | null;
  lastDate: string | null;
  folders: string[];
  /** Every message of the conversation as folder path + UID. */
  uids: { folder: string; uid: number }[];
}

export interface ServerThreadListing {
  folder: string;
  /** native (server thread ids), server (RFC 5256 THREAD) or headers. */
  source: string;
  totalThreads: number;
  scannedMessages: number;
  windowComplete: boolean;
  page: number;
  limit: number;
  hasMore: boolean;
  threads: ServerThreadSummary[];
}

/** GET /threads: a folder's conversations, newest activity first. */
export async function listThreads(
  folderPath: string,
  options: { page?: number; limit?: number; window?: number; includeSent?: boolean; unread?: boolean } = {}
): Promise<ServerThreadListing | null> {
  const query = new URLSearchParams({ folder: folderPath });
  if (options.page) query.set('page', String(options.page));
  if (options.limit) query.set('limit', String(options.limit));
  if (options.window) query.set('window', String(options.window));
  if (options.includeSent) query.set('includeSent', 'true');
  if (options.unread) query.set('unread', 'true');
  try {
    const data = await apiClient.get<{ result?: ServerThreadListing }>(`/threads?${query}`);
    return data?.result ?? null;
  } catch {
    return null;
  }
}
