import { apiClient } from '@/lib/api/client';
import { mutate } from '@/lib/api/handlers/messageRequest';
import { readSessions } from '@/lib/accounts/sessionVault';
import { useToastStore } from '@/stores/useToastStore';
import { useUnifiedInboxStore } from '@/stores/useUnifiedInboxStore';
import type { UnifiedMessage } from './unifiedInbox';

const FOLDER_QUERY = `folder=${encodeURIComponent('INBOX')}`;

const uidOf = (message: UnifiedMessage): string => message.id.replace(/^msg-/, '');

async function send(
  message: UnifiedMessage,
  request: (options: { token: string }) => Promise<unknown>,
  failureTitle: string
): Promise<boolean> {
  const session = readSessions().find((entry) => entry.email === message.accountEmail);
  const result = session ? await mutate(() => request({ token: session.token })) : null;
  if (result) return true;
  useToastStore.getState().addToast({
    title: failureTitle,
    description: `The server for ${message.accountEmail} did not accept the change.`,
    type: 'error',
  });
  return false;
}

async function setFlag(message: UnifiedMessage, flag: string, patch: Pick<Partial<UnifiedMessage>, 'isRead' | 'isFlagged'>) {
  const { patchMessage } = useUnifiedInboxStore.getState();
  patchMessage(message.rowKey, patch);
  const ok = await send(
    message,
    (options) => apiClient.patch(`/handle-flags?flag=${flag}&${FOLDER_QUERY}`, { uids: [uidOf(message)] }, options),
    'Could not update the message'
  );
  if (!ok) patchMessage(message.rowKey, { isRead: message.isRead, isFlagged: message.isFlagged });
}

export const setUnifiedRead = (message: UnifiedMessage, isRead: boolean): Promise<void> =>
  setFlag(message, isRead ? 'mark_as_read' : 'mark_as_unread', { isRead });

export const setUnifiedFlag = (message: UnifiedMessage, isFlagged: boolean): Promise<void> =>
  setFlag(message, isFlagged ? 'flag' : 'unflag', { isFlagged });

async function remove(
  message: UnifiedMessage,
  request: (options: { token: string }) => Promise<unknown>,
  done: string,
  failureTitle: string
): Promise<void> {
  if (!(await send(message, request, failureTitle))) return;
  useUnifiedInboxStore.getState().removeMessage(message.rowKey);
  useToastStore.getState().addToast({ title: done, description: message.subject || '(No subject)', type: 'info' });
}

export const deleteUnified = (message: UnifiedMessage): Promise<void> =>
  remove(
    message,
    (options) =>
      apiClient.delete(`/delete-email?${FOLDER_QUERY}`, { ...options, body: JSON.stringify({ uids: [uidOf(message)] }) }),
    'Deleted',
    'Could not delete'
  );

export const archiveUnified = (message: UnifiedMessage): Promise<void> =>
  remove(
    message,
    (options) => apiClient.patch('/move-email', { uids: [uidOf(message)], current: 'INBOX', target: 'archive' }, options),
    'Archived',
    'Could not archive'
  );
