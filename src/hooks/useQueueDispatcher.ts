'use client';

import { useEffect, useRef } from 'react';
import { useOutboxStore, QueuedOutgoingMail } from '@/stores/useOutboxStore';
import { useToastStore } from '@/stores/useToastStore';
import { emailsApi } from '@/lib/api';
import { splitAddresses } from '@/lib/compose/addressList';

export async function dispatchQueuedMail(item: QueuedOutgoingMail): Promise<boolean> {
  const toRecipients = splitAddresses(item.to);
  const ccRecipients = item.cc ? splitAddresses(item.cc) : undefined;
  const bccRecipients = item.bcc ? splitAddresses(item.bcc) : undefined;

  try {
    const sent = await emailsApi.sendEmail({
      to: toRecipients.length > 0 ? toRecipients : item.to,
      cc: ccRecipients,
      bcc: bccRecipients,
      subject: item.subject || '(No subject)',
      bodyText: item.bodyText,
      bodyHtml: item.bodyHtml,
      replyToMessageId: item.replyToMessageId,
    });
    if (!sent.success) throw new Error(sent.message);
    useOutboxStore.getState().removeItem(item.id);
    useToastStore.getState().addToast({
      title: item.status === 'scheduled' ? 'Scheduled mail sent' : 'Queued mail sent',
      description: `Delivered "${item.subject || '(No subject)'}" to ${item.to}.`,
      type: 'success',
    });
    return true;
  } catch (err) {
    useOutboxStore
      .getState()
      .markError(item.id, err instanceof Error ? err.message : 'Delivery failed');
    return false;
  }
}

export function QueueDispatcherBridge() {
  const busyRef = useRef(false);

  useEffect(() => {
    const processQueues = async () => {
      if (busyRef.current) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      busyRef.current = true;
      try {
        const now = Date.now();
        const items = useOutboxStore.getState().items;
        const due = items.filter(
          (i) =>
            i.status === 'outbox' ||
            (i.status === 'scheduled' && i.scheduledFor && new Date(i.scheduledFor).getTime() <= now)
        );
        for (const item of due) {
          if (item.status === 'outbox' && item.lastError) continue; // Wait for manual retry or next reconnect
          await dispatchQueuedMail(item);
        }
      } finally {
        busyRef.current = false;
      }
    };

    const onOnline = () => {
      const { items } = useOutboxStore.getState();
      items
        .filter((i) => i.status === 'outbox')
        .forEach((i) => void dispatchQueuedMail(i));
    };

    void processQueues();
    const timer = window.setInterval(processQueues, 30_000);
    window.addEventListener('online', onOnline);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  return null;
}
