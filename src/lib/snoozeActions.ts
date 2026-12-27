import { emailsApi } from '@/lib/api';
import { getCachedEmailById, patchCachedEmail } from '@/lib/idb/mailCacheDb';
import { refsForIds, rowsForRefs } from '@/lib/mailRows';
import { useMailStore } from '@/stores/useMailStore';
import type { MailMessageMetadata } from '@/types';
import { useSnoozeStore, type SnoozedItem } from '@/stores/useSnoozeStore';
import { useToastStore } from '@/stores/useToastStore';
import { formatSnoozeTime, parseSnoozeUntil, readSnooze, snoozeKeyword, toSnoozedItem, withoutSnoozeKeyword } from './snooze';

/** Snooze messages until a time (Date, ISO, preset or menu label). */
export async function snoozeMessages(
  targets: readonly string[] | readonly MailMessageMetadata[],
  untilInput: string | Date | undefined
): Promise<void> {
  const until = parseSnoozeUntil(untilInput);
  const keyword = snoozeKeyword(until);
  const mail = useMailStore.getState();
  const messages =
    typeof targets[0] === 'string'
      ? rowsForRefs(mail, refsForIds(mail, targets as string[], mail.selectedFolderId))
      : (targets as MailMessageMetadata[]);
  if (messages.length === 0) return;
  const snoozeStore = useSnoozeStore.getState();

  const requests = messages.map(async (message) => {
    const known = snoozeStore.items.find((i) => i.id === message.id && i.folderId === message.folderId);
    const previous = readSnooze(message)?.keyword ?? known?.keyword;
    snoozeStore.upsert(toSnoozedItem(message, until, keyword));
    mail.snoozeEmail(message.id, message.folderId);
    const stale = previous && previous !== keyword ? [previous] : [];
    const accepted = await emailsApi.handleCustomFlags([message.id], [keyword], stale, message.folderId);
    if (!accepted) snoozeStore.remove(message.id, message.folderId);
    return accepted ? null : message;
  });
  useToastStore.getState().addToast({
    title: messages.length === 1 ? 'Snoozed' : `${messages.length} messages snoozed`,
    description: `Back in your inbox ${formatSnoozeTime(until)}.`,
    type: 'info',
  });

  const refused = (await Promise.all(requests)).filter((m) => m !== null);
  if (refused.length === 0) return;
  for (const folderId of new Set(refused.map((m) => m.folderId))) reloadIfOpen(folderId);
  useToastStore.getState().addToast({
    title: 'Could not snooze',
    description: `The server did not accept the change, so ${refused.length === 1 ? 'the message was' : `${refused.length} messages were`} put back.`,
    type: 'error',
  });
}

function reloadIfOpen(folderId: string): void {
  const mail = useMailStore.getState();
  if (mail.selectedFolderId === folderId) void mail.refreshFolder(folderId);
}

/** Change the wake time of an already snoozed message. */
export async function rescheduleSnooze(item: SnoozedItem, untilInput: string | Date): Promise<void> {
  const until = parseSnoozeUntil(untilInput);
  const keyword = snoozeKeyword(until);
  const { upsert } = useSnoozeStore.getState();
  upsert({ ...item, until: until.toISOString(), keyword });
  const stale = item.keyword === keyword ? [] : [item.keyword];
  if (await emailsApi.handleCustomFlags([item.id], [keyword], stale, item.folderId)) return;
  upsert(item);
  useToastStore.getState().addToast({
    title: 'Could not reschedule',
    description: 'The server did not accept the new time, so the old one still applies.',
    type: 'error',
  });
}

/**
 * Bring a message back: drop the keyword, mark it unread, and reload its
 * folder if it's open. `silent` skips the toast (used for batches).
 */
export async function unsnoozeMessage(item: SnoozedItem, silent = false): Promise<void> {
  useSnoozeStore.getState().remove(item.id, item.folderId);
  await Promise.allSettled([
    emailsApi.handleCustomFlags([item.id], [], [item.keyword], item.folderId),
    emailsApi.markAsRead(item.id, false, item.folderId),
  ]);
  // A cached copy still carrying the keyword would snooze it, and mark it unread, all over again.
  const cached = await getCachedEmailById(item.id, item.folderId);
  if (cached) await patchCachedEmail(item.folderId, item.id, { ...withoutSnoozeKeyword(cached), isRead: false });
  reloadIfOpen(item.folderId);
  if (!silent) {
    useToastStore.getState().addToast({
      title: 'Back from snooze',
      description: item.message.subject || '(No subject)',
      type: 'info',
    });
  }
}
