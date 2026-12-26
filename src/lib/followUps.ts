import type { MailMessageMetadata } from '@/types';
import { normalizeMessageId, useFollowUpStore, type FollowUp } from '@/stores/useFollowUpStore';
import { useMailStore } from '@/stores/useMailStore';

const ID_PATTERN = /<[^<>\s]+>/g;

function referencedIds(message: MailMessageMetadata): string[] {
  const raw = message as unknown as Record<string, unknown>;
  const text = [message.inReplyTo ?? raw.in_reply_to, message.references].filter(Boolean).join(' ');
  return (text.match(ID_PATTERN) ?? []).map(normalizeMessageId);
}

/**
 * Finds replies to waiting follow-ups among `messages`: a message that
 * references the sent Message-ID and wasn't sent by the user.
 * Returns follow-up id → reply date.
 */
export function detectReplies(
  waiting: readonly FollowUp[],
  messages: readonly MailMessageMetadata[],
  myEmails: readonly string[]
): Map<string, string> {
  const mine = new Set(myEmails.map((e) => e.toLowerCase()));
  const byMessageId = new Map(waiting.filter((f) => !f.repliedAt).map((f) => [f.messageId, f]));
  const replies = new Map<string, string>();
  if (byMessageId.size === 0) return replies;

  for (const message of messages) {
    if (mine.has((message.fromAddress || '').toLowerCase())) continue;
    for (const id of referencedIds(message)) {
      const followUp = byMessageId.get(id);
      if (!followUp || new Date(message.date) < new Date(followUp.sentAt)) continue;
      const previous = replies.get(followUp.id);
      if (!previous || message.date < previous) replies.set(followUp.id, message.date);
    }
  }
  return replies;
}

/** Remind-at time `days` after now, at 9 AM local. */
export function remindAfterDays(days: number, from = new Date()): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + days);
  d.setHours(9, 0, 0, 0);
  return d;
}

export const FOLLOW_UP_DAY_OPTIONS = [1, 2, 3, 5, 7] as const;

/** Records a just-sent message as "waiting on a reply" (compose's Remind me toggle). */
export function trackSentFollowUp(
  sent: { subject: string; to: string; remindNoReplyDays?: number | null },
  messageId: string
): void {
  if (!sent.remindNoReplyDays) return;
  useFollowUpStore.getState().track({
    messageId,
    subject: sent.subject || '(No subject)',
    to: sent.to,
    accountId: useMailStore.getState().selectedAccountId,
    sentAt: new Date().toISOString(),
    remindAt: remindAfterDays(sent.remindNoReplyDays).toISOString(),
  });
}
