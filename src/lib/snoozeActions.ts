import { emailsApi } from '@/lib/api';
import { refsForIds, rowsForRefs } from '@/lib/mailRows';
import { useMailStore } from '@/stores/useMailStore';
import type { MailMessageMetadata } from '@/types';
import { useSnoozeStore, type SnoozedItem } from '@/stores/useSnoozeStore';
import { useToastStore } from '@/stores/useToastStore';
import { formatSnoozeTime, parseSnoozeUntil, readSnooze, snoozeKeyword, toSnoozedItem } from './snooze';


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
  const snoozeStore = useSnoozeStore.getState();

  for (const message of messages) {
    const previous = readSnooze(message)?.keyword ?? snoozeStore.items.find((i) => i.id === message.id)?.keyword;
    snoozeStore.upsert(toSnoozedItem(message, until, keyword));
    mail.snoozeEmail(message.id, message.folderId);
    void emailsApi.handleCustomFlags([message.id], [keyword], previous && previous !== keyword ? [previous] : [], message.folderId);
  }
  if (messages.length > 0) {
    useToastStore.getState().addToast({
      title: messages.length === 1 ? 'Snoozed' : `${messages.length} messages snoozed`,
      description: `Back in your inbox ${formatSnoozeTime(until)}.`,
      type: 'info',
    });
  }
}

/** Change the wake time of an already snoozed message. */
export async function rescheduleSnooze(item: SnoozedItem, untilInput: string | Date): Promise<void> {
  const until = parseSnoozeUntil(untilInput);
  const keyword = snoozeKeyword(until);
  useSnoozeStore.getState().upsert({ ...item, until: until.toISOString(), keyword });
  await emailsApi.handleCustomFlags([item.id], [keyword], [item.keyword], item.folderId);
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
  const mail = useMailStore.getState();
  if (mail.selectedFolderId === item.folderId) void mail.refreshFolder(item.folderId);
  if (!silent) {
    useToastStore.getState().addToast({
      title: 'Back from snooze',
      description: item.message.subject || '(No subject)',
      type: 'info',
    });
  }
}
