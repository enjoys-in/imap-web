import type { MailMessageMetadata } from '@/types';
import { useSnoozeStore } from '@/stores/useSnoozeStore';
import { readSnooze, toSnoozedItem } from './snooze';

/**
 * Drops still-snoozed messages from a folder listing. Snoozes set on another
 * device or tab (seen only as the server keyword) are added to the snooze
 * list; due ones stay visible and are woken by useSnoozeWaker.
 */
export function withoutSnoozed(messages: MailMessageMetadata[], now = Date.now()): MailMessageMetadata[] {
  const store = useSnoozeStore.getState();
  return messages.filter((message) => {
    const keyword = readSnooze(message);
    const local = store.items.find((i) => i.id === message.id && i.folderId === message.folderId);
    const until = keyword?.until ?? (local ? new Date(local.until) : null);
    if (!until) return true;
    if (!local && keyword) store.upsert(toSnoozedItem(message, until, keyword.keyword));
    return until.getTime() <= now;
  });
}
