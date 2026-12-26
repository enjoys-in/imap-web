import { emailsApi } from '@/lib/api';
import type { SendEmailPayload } from '@/lib/api/handlers/email';
import { toOutgoingAttachments } from '@/lib/attachmentFiles';
import { findRegisteredSpecialFolder, getRegisteredFolder } from '@/lib/folders';
import { invalidateFolderSync } from '@/lib/idb/mailCacheDb';
import { isServerMessageId } from '@/lib/messageKey';
import { useContactsStore } from '@/stores/useContactsStore';
import { useMailStore } from '@/stores/useMailStore';
import { useOutboxStore } from '@/stores/useOutboxStore';
import { useToastStore } from '@/stores/useToastStore';
import type { ComposeSnapshot } from '@/stores/useUndoSendStore';
import type { MailMessage } from '@/types';
import type { AccountCompositionSettings } from '@/types/perAccountSettings';
import { buildOutgoingBodies, composeBodyText, previewHtml, type OutgoingBodies } from './composeBody';
import { bareAddress, getComposeIdentity, splitAddresses } from './composePreferences';

/**
 * Delivery of a composed message once the undo-send delay is over:
 * optimistic copy in Sent, the API call, Outbox fallback and the
 * "add recipients to People" preference.
 */

const isReplyMode = (mode: ComposeSnapshot['mode']): boolean =>
  mode === 'reply' || mode === 'replyAll' || mode === 'forward';

/** The original's folder path and UID, for the server to thread the reply and flag the original. */
function replyToOf(snapshot: ComposeSnapshot): SendEmailPayload['replyTo'] {
  const target = snapshot.replyTarget;
  const folder = target ? getRegisteredFolder(target.folderId)?.fullName : undefined;
  return target && folder ? { folder, uid: target.uid, kind: target.kind } : undefined;
}

const draftUidOf = (draftId?: string): number | undefined =>
  draftId && isServerMessageId(draftId) ? Number(draftId.replace(/^msg-/, '')) : undefined;

function sentPreview(snapshot: ComposeSnapshot, bodies: OutgoingBodies, accountId: string): MailMessage {
  const me = getComposeIdentity();
  const isThreaded = isReplyMode(snapshot.mode) && Boolean(snapshot.threadId);
  const text = bodies.bodyText ?? composeBodyText(snapshot.body);
  return {
    id: `sent-${Date.now()}`,
    folderId: findRegisteredSpecialFolder('Sent', accountId)?.id ?? '',
    accountId,
    uid: 0,
    threadId: isThreaded && snapshot.threadId ? snapshot.threadId : `thread-${Date.now()}`,
    inReplyTo: snapshot.inReplyTo,
    subject: snapshot.subject || '(No subject)',
    fromName: me.name,
    fromAddress: me.email,
    to: snapshot.to,
    cc: snapshot.cc || undefined,
    date: new Date().toISOString(),
    size: (bodies.bodyHtml?.length ?? 0) + text.length + 1024,
    preview: text.replace(/\s+/g, ' ').slice(0, 80),
    bodyText: text,
    bodyHtml: previewHtml(bodies),
    isRead: true,
    isFlagged: false,
    isPinned: false,
    isAnswered: false,
    isForwarded: false,
    isDraft: false,
    isThread: isThreaded,
    conversationType: isThreaded ? 'thread' : 'single',
    hasAttachments: snapshot.attachments.length > 0,
    hasCalendar: false,
    isBodyDownloaded: true,
  };
}

function showInSent(message: MailMessage, draftId?: string): void {
  const { localEmails, removeEmailFromFolder } = useMailStore.getState();
  const threaded = localEmails.map((e) =>
    message.isThread && e.threadId === message.threadId
      ? { ...e, isThread: true, threadCount: (e.threadCount || 1) + 1, conversationType: 'thread' as const }
      : e
  );
  useMailStore.setState({ localEmails: [message, ...threaded] });
  if (message.folderId) void invalidateFolderSync(message.folderId);
  const drafts = findRegisteredSpecialFolder('Drafts', message.accountId);
  if (draftId && drafts) removeEmailFromFolder(drafts.id, draftId);
}

/** Saves recipients who are not in People yet (Composition > Add new recipients to People). */
export function collectRecipients(snapshot: Pick<ComposeSnapshot, 'to' | 'cc' | 'bcc'>): number {
  const contacts = useContactsStore.getState();
  const known = new Set(contacts.contacts.map((c) => c.email.toLowerCase()));
  let added = 0;
  for (const entry of [snapshot.to, snapshot.cc, snapshot.bcc].flatMap(splitAddresses)) {
    const email = bareAddress(entry);
    if (!email.includes('@') || known.has(email)) continue;
    const name = entry.replace(/<[^>]+>/, '').replace(/"/g, '').trim();
    contacts.addContact({ name: name && name !== entry ? name : email, email, groups: [], source: 'mail' });
    known.add(email);
    added += 1;
  }
  return added;
}

function queueInOutbox(snapshot: ComposeSnapshot, bodies: OutgoingBodies, lastError?: string): void {
  useOutboxStore.getState().enqueueOutbox({
    to: snapshot.to,
    cc: snapshot.cc || undefined,
    bcc: snapshot.bcc || undefined,
    subject: snapshot.subject || '(No subject)',
    bodyText: bodies.bodyText ?? '',
    bodyHtml: bodies.bodyHtml ?? '',
    replyToMessageId: snapshot.inReplyTo,
    lastError,
  });
}

/** Sends the message (or queues it in the Outbox when offline or on failure). */
export async function deliverMessage(
  snapshot: ComposeSnapshot,
  prefs: AccountCompositionSettings
): Promise<{ messageId?: string } | undefined> {
  const accountId = useMailStore.getState().selectedAccountId;
  const bodies = buildOutgoingBodies(snapshot.body, prefs);
  const toast = useToastStore.getState().addToast;
  showInSent(sentPreview(snapshot, bodies, accountId), snapshot.draftId);
  if (prefs.autoAddOutgoingToCollected) collectRecipients(snapshot);

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    queueInOutbox(snapshot, bodies);
    toast({ title: 'Queued in Outbox', description: 'You are offline. It will send when you reconnect.', type: 'warning' });
    return;
  }

  try {
    const to = splitAddresses(snapshot.to);
    const cc = splitAddresses(snapshot.cc);
    const bcc = splitAddresses(snapshot.bcc);
    const res = await emailsApi.sendEmail({
      to: to.length ? to : snapshot.to,
      cc: cc.length ? cc : undefined,
      bcc: bcc.length ? bcc : undefined,
      subject: snapshot.subject || '(No subject)',
      ...bodies,
      attachments: await toOutgoingAttachments(snapshot.attachments),
      replyToMessageId: snapshot.inReplyTo,
      references: snapshot.references,
      replyTo: replyToOf(snapshot),
      draftUid: draftUidOf(snapshot.draftId),
    });
    if (!res.success) throw new Error(res.message);
    toast({ title: 'Message sent', description: res.message || 'Email sent successfully', type: 'success' });
    return { messageId: res.messageId };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to send.';
    queueInOutbox(snapshot, bodies, message);
    toast({ title: 'Saved to Outbox', description: `${message} Retry from the Outbox queue.`, type: 'error' });
  }
}
