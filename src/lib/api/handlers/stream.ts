import { getClientConfig } from '@/config/clientConfig';
import { withApiKeyQuery } from '../apiKey';
import { getAuthToken } from '../client';
import type { StorageQuotaInfo } from './folderQuota';

/**
 * Standardized IMAP IDLE Server-Sent Event types emitted by backend /api/stream.
 */
export enum EmailStreamEventType {
  CONNECTED = 'connected',
  MAILBOX_CHANGE = 'mailbox:change',
  MAILBOX_EXPUNGE = 'mailbox:expunge',
  MESSAGE_FLAGS = 'message:flags',
  QUOTA_UPDATE = 'quota:update',
  WARNING = 'warning',
  SYNC_START = 'sync:start',
  SYNC_FOLDER = 'sync:folder',
  SYNC_COMPLETE = 'sync:complete',
  JOB_STATUS = 'job:status',
  PREFERENCES_CHANGE = 'preferences:change',
}

// Alias for convenience
export const ImapStreamEvent = EmailStreamEventType;
export type ImapStreamEvent = EmailStreamEventType;

export type MutationReason = 'delete' | 'move' | 'copy' | 'flags' | 'empty' | 'append';

export interface FolderTotalsPayload {
  totalCount?: number;
  unreadCount?: number;
  quota?: StorageQuotaInfo | null;
  quotaDeferred?: boolean;
  reason?: MutationReason;
}

export interface PreferencesChangeEventPayload {
  revision: number;
}

export interface QuotaUpdateEventPayload {
  quota: StorageQuotaInfo;
}

export interface MailboxChangeMessage {
  uid: number;
  from?: string;
  subject?: string;
  date?: string;
}

export interface MailboxChangeEventPayload extends FolderTotalsPayload {
  path: string;
  count: number;
  prevCount: number;
  newCount?: number;
  messages?: MailboxChangeMessage[];
}

export interface MailboxExpungeEventPayload extends FolderTotalsPayload {
  path: string;
  seq?: number;
  uid?: number;
  vanished: boolean;
  removed?: number[];
  removedCount?: number;
}

export interface MessageFlagsEventPayload extends FolderTotalsPayload {
  path: string;
  seq?: number;
  uid?: number;
  flags: string[];
}

/** GET /sync-all progress. */
export interface SyncStartEventPayload {
  folders: number;
}

export interface SyncFolderEventPayload {
  path: string;
  index: number;
  total: number;
  newCount: number;
  storedCount?: number;
  removedCount?: number;
  totalCount?: number;
  unreadCount?: number;
}

export interface SyncCompleteEventPayload {
  folders: number;
  newMessages: number;
  mailboxes?: unknown[];
  quota?: StorageQuotaInfo | null;
}

/** A background job you started (delete all, move all, mark all, empty folder). */
export interface JobStatusEventPayload {
  id: string;
  type: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface ConnectedEventPayload {
  email: string;
  time: string;
}

export interface EmailStreamHandlers {
  onConnected?: (data: ConnectedEventPayload) => void;
  onMailboxChange?: (data: MailboxChangeEventPayload) => void;
  onMailboxExpunge?: (data: MailboxExpungeEventPayload) => void;
  onMessageFlags?: (data: MessageFlagsEventPayload) => void;
  onQuotaUpdate?: (data: QuotaUpdateEventPayload) => void;
  onWarning?: (data: { message: string; rule?: string; retry?: boolean; retryAfterMs?: number }) => void;
  onSyncStart?: (data: SyncStartEventPayload) => void;
  onSyncFolder?: (data: SyncFolderEventPayload) => void;
  onSyncComplete?: (data: SyncCompleteEventPayload) => void;
  onJobStatus?: (data: JobStatusEventPayload) => void;
  onPreferencesChange?: (data: PreferencesChangeEventPayload) => void;
  onError?: (err: Event) => void;
  onEvent?: (eventType: EmailStreamEventType, data: any) => void;
}

/**
 * Subscribes to real-time IMAP IDLE push events via Server-Sent Events (SSE).
 * Returns an unsubscribe cleanup function.
 */
export function subscribeToEmailStream(handlers: EmailStreamHandlers): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const { apiUrl } = getClientConfig();
  const cleanApiUrl = apiUrl.replace(/\/+$/, '');
  const token = getAuthToken();
  // EventSource can't send headers, so the token and api_key travel in the query.
  const streamUrl = withApiKeyQuery(
    token ? `${cleanApiUrl}/stream?${new URLSearchParams({ token }).toString()}` : `${cleanApiUrl}/stream`
  );

  // With a token the shared cookie is left out: it belongs to whichever mailbox signed in last.
  const eventSource = new EventSource(streamUrl, { withCredentials: !token });

  const parseData = (e: MessageEvent) => {
    try {
      return JSON.parse(e.data);
    } catch {
      return e.data;
    }
  };

  const registerListener = (
    eventType: EmailStreamEventType,
    handler?: (data: any) => void
  ) => {
    eventSource.addEventListener(eventType, (e: MessageEvent) => {
      const data = parseData(e);
      handler?.(data);
      handlers.onEvent?.(eventType, data);
    });
  };

  registerListener(EmailStreamEventType.CONNECTED, handlers.onConnected);
  registerListener(EmailStreamEventType.MAILBOX_CHANGE, handlers.onMailboxChange);
  registerListener(EmailStreamEventType.MAILBOX_EXPUNGE, handlers.onMailboxExpunge);
  registerListener(EmailStreamEventType.MESSAGE_FLAGS, handlers.onMessageFlags);
  registerListener(EmailStreamEventType.QUOTA_UPDATE, handlers.onQuotaUpdate);
  registerListener(EmailStreamEventType.WARNING, handlers.onWarning);
  registerListener(EmailStreamEventType.SYNC_START, handlers.onSyncStart);
  registerListener(EmailStreamEventType.SYNC_FOLDER, handlers.onSyncFolder);
  registerListener(EmailStreamEventType.SYNC_COMPLETE, handlers.onSyncComplete);
  registerListener(EmailStreamEventType.JOB_STATUS, handlers.onJobStatus);
  registerListener(EmailStreamEventType.PREFERENCES_CHANGE, handlers.onPreferencesChange);

  eventSource.onerror = (err) => {
    handlers.onError?.(err);
  };

  // Return unsubscribe closure to prevent memory leaks in client
  return () => {
    eventSource.close();
  };
}
