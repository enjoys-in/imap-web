'use client';

import { normalizeMessageId, useFollowUpStore } from '@/stores/useFollowUpStore';
import { useToastStore } from '@/stores/useToastStore';
import { remindAfterDays } from '@/lib/followUps';
import type { MailMessage, MailMessageMetadata } from '@/types';

/** "Remind me if no reply" for a message the user sent. */
export function useMessageFollowUp(email: MailMessage | MailMessageMetadata, myEmails: readonly string[]) {
  const messageId = email.messageIdHeader ? normalizeMessageId(email.messageIdHeader) : '';
  const existing = useFollowUpStore((s) => (messageId ? s.items.find((i) => i.messageId === messageId && !i.repliedAt) : undefined));
  const track = useFollowUpStore((s) => s.track);
  const remove = useFollowUpStore((s) => s.remove);
  const addToast = useToastStore((s) => s.addToast);

  const isMine = myEmails.some((e) => e.toLowerCase() === (email.fromAddress || '').toLowerCase());

  const remind = (days: number) => {
    if (!messageId) return;
    const remindAt = remindAfterDays(days);
    track({
      messageId,
      subject: email.subject || '(No subject)',
      to: email.to,
      accountId: email.accountId,
      sentAt: email.date,
      remindAt: remindAt.toISOString(),
    });
    addToast({
      title: 'Waiting on a reply',
      description: `We'll remind you on ${remindAt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} if nobody answers.`,
      type: 'info',
    });
  };

  return {
    /** Only sent messages with a Message-ID can be tracked. */
    available: isMine && Boolean(messageId),
    isTracked: Boolean(existing),
    remind,
    stop: () => existing && remove(existing.id),
  };
}
