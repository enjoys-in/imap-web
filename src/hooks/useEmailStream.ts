'use client';

import { useEffect, useRef } from 'react';
import { useEventListener, useReactEvent } from '@enjoys/react-api/events';
import { useToastStore } from '@/stores/useToastStore';
import {
  EmailStreamEventType,
  subscribeToEmailStream,
  type ConnectedEventPayload,
  type MailboxChangeEventPayload,
  type MailboxExpungeEventPayload,
  type MessageFlagsEventPayload,
  type QuotaUpdateEventPayload,
  type EmailStreamHandlers,
  type SyncStartEventPayload,
  type SyncFolderEventPayload,
  type SyncCompleteEventPayload,
  type JobStatusEventPayload,
  type PreferencesChangeEventPayload,
} from '@/lib/api';

/**
 * Type-safe event map for AirSend IMAP real-time IDLE events.
 */
export type AirSendEventMap = {
  [EmailStreamEventType.CONNECTED]: ConnectedEventPayload;
  [EmailStreamEventType.MAILBOX_CHANGE]: MailboxChangeEventPayload;
  [EmailStreamEventType.MAILBOX_EXPUNGE]: MailboxExpungeEventPayload;
  [EmailStreamEventType.MESSAGE_FLAGS]: MessageFlagsEventPayload;
  [EmailStreamEventType.QUOTA_UPDATE]: QuotaUpdateEventPayload;
  [EmailStreamEventType.WARNING]: { message: string; rule?: string; retry?: boolean; retryAfterMs?: number };
  [EmailStreamEventType.SYNC_START]: SyncStartEventPayload;
  [EmailStreamEventType.SYNC_FOLDER]: SyncFolderEventPayload;
  [EmailStreamEventType.SYNC_COMPLETE]: SyncCompleteEventPayload;
  [EmailStreamEventType.JOB_STATUS]: JobStatusEventPayload;
  [EmailStreamEventType.PREFERENCES_CHANGE]: PreferencesChangeEventPayload;
};

const JOB_LABELS: Record<string, string> = {
  'imap:delete_messages': 'Delete',
  'imap:delete_all_messages': 'Empty folder',
  'imap:move_all_messages': 'Move all',
  'imap:mark_all_read': 'Mark all as read',
  'imap:mark_all_unread': 'Mark all as unread',
  'imap:global_sync': 'Full sync',
  'imap:expunge_mailbox': 'Clean up folder',
  'imap:bulk_flag_update': 'Update flags',
};

/** Tells the user how a background job they started ended. */
function announceJob(job: JobStatusEventPayload): void {
  if (job.status !== 'completed' && job.status !== 'failed') return;
  const label = JOB_LABELS[job.type] ?? 'Background task';
  useToastStore.getState().addToast(
    job.status === 'completed'
      ? { title: `${label} finished`, description: 'The server has finished the task.', type: 'success' }
      : { title: `${label} failed`, description: job.error || 'The server could not finish the task.', type: 'error' }
  );
}

/**
 * Custom hook to listen to typed AirSend email events anywhere in the app
 * using @enjoys/react-api/events.
 *
 * Automatically manages subscription lifecycle on mount/unmount and guards
 * against stale closures.
 *
 * @example
 * ```tsx
 * useEmailEventListener(EmailStreamEventType.MAILBOX_CHANGE, (data) => {
 *   console.log('New message in:', data.path, 'Count:', data.count);
 * });
 * ```
 */
export function useEmailEventListener<K extends keyof AirSendEventMap>(
  event: K,
  handler: (data: AirSendEventMap[K]) => void
): void {
  useEventListener<AirSendEventMap, K>(event, handler);
}

/**
 * Custom hook that connects to the backend Server-Sent Events (/api/stream)
 * and bridges incoming IDLE push events into the @enjoys/react-api event bus.
 *
 * Can be mounted at the layout or session root level.
 */
export function useEmailStream(callbacks?: EmailStreamHandlers): void {
  const { emit: emitConnected } = useReactEvent<AirSendEventMap, EmailStreamEventType.CONNECTED>(
    EmailStreamEventType.CONNECTED
  );
  const { emit: emitMailboxChange } = useReactEvent<AirSendEventMap, EmailStreamEventType.MAILBOX_CHANGE>(
    EmailStreamEventType.MAILBOX_CHANGE
  );
  const { emit: emitMailboxExpunge } = useReactEvent<AirSendEventMap, EmailStreamEventType.MAILBOX_EXPUNGE>(
    EmailStreamEventType.MAILBOX_EXPUNGE
  );
  const { emit: emitMessageFlags } = useReactEvent<AirSendEventMap, EmailStreamEventType.MESSAGE_FLAGS>(
    EmailStreamEventType.MESSAGE_FLAGS
  );
  const { emit: emitQuotaUpdate } = useReactEvent<AirSendEventMap, EmailStreamEventType.QUOTA_UPDATE>(
    EmailStreamEventType.QUOTA_UPDATE
  );
  const { emit: emitWarning } = useReactEvent<AirSendEventMap, EmailStreamEventType.WARNING>(
    EmailStreamEventType.WARNING
  );
  const { emit: emitSyncStart } = useReactEvent<AirSendEventMap, EmailStreamEventType.SYNC_START>(
    EmailStreamEventType.SYNC_START
  );
  const { emit: emitSyncFolder } = useReactEvent<AirSendEventMap, EmailStreamEventType.SYNC_FOLDER>(
    EmailStreamEventType.SYNC_FOLDER
  );
  const { emit: emitSyncComplete } = useReactEvent<AirSendEventMap, EmailStreamEventType.SYNC_COMPLETE>(
    EmailStreamEventType.SYNC_COMPLETE
  );
  const { emit: emitJobStatus } = useReactEvent<AirSendEventMap, EmailStreamEventType.JOB_STATUS>(
    EmailStreamEventType.JOB_STATUS
  );

  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  useEffect(() => {
    const unsubscribe = subscribeToEmailStream({
      onConnected: (data) => {
        emitConnected(data);
        callbacksRef.current?.onConnected?.(data);
      },
      onMailboxChange: (data) => {
        emitMailboxChange(data);
        callbacksRef.current?.onMailboxChange?.(data);
      },
      onMailboxExpunge: (data) => {
        emitMailboxExpunge(data);
        callbacksRef.current?.onMailboxExpunge?.(data);
      },
      onMessageFlags: (data) => {
        emitMessageFlags(data);
        callbacksRef.current?.onMessageFlags?.(data);
      },
      onQuotaUpdate: (data) => {
        emitQuotaUpdate(data);
        callbacksRef.current?.onQuotaUpdate?.(data);
      },
      onWarning: (data) => {
        emitWarning(data);
        callbacksRef.current?.onWarning?.(data);
      },
      onSyncStart: (data) => {
        emitSyncStart(data);
        callbacksRef.current?.onSyncStart?.(data);
      },
      onSyncFolder: (data) => {
        emitSyncFolder(data);
        callbacksRef.current?.onSyncFolder?.(data);
      },
      onSyncComplete: (data) => {
        emitSyncComplete(data);
        callbacksRef.current?.onSyncComplete?.(data);
      },
      onJobStatus: (data) => {
        emitJobStatus(data);
        announceJob(data);
        callbacksRef.current?.onJobStatus?.(data);
      },
      onPreferencesChange: (data) => callbacksRef.current?.onPreferencesChange?.(data),
      onError: (err) => {
        callbacksRef.current?.onError?.(err);
      },
    });

    return () => {
      unsubscribe();
    };
  }, [
    emitConnected,
    emitMailboxChange,
    emitMailboxExpunge,
    emitMessageFlags,
    emitQuotaUpdate,
    emitWarning,
    emitSyncStart,
    emitSyncFolder,
    emitSyncComplete,
    emitJobStatus,
  ]);
}
