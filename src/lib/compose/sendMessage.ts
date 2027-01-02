import { emailsApi } from '@/lib/api';
import type { SendEmailPayload } from '@/lib/api/handlers/email';
import { toOutgoingAttachments } from '@/lib/attachmentFiles';
import { findRegisteredSpecialFolder, getRegisteredFolder } from '@/lib/folders';
import { invalidateFolderSync } from '@/lib/idb/mailCacheDb';
import { isServerMessageId } from '@/lib/messageKey';
import { useContactsStore } from '@/stores/useContactsStore';
import { useMailStore } from '@/stores/useMailStore';
import { useComposeStore } from '@/stores/useComposeStore';
import { useOutboxStore } from '@/stores/useOutboxStore';
import { useToastStore } from '@/stores/useToastStore';
import type { ComposeSnapshot } from '@/stores/useUndoSendStore';
import type { MailMessage } from '@/types';
import type { AccountCompositionSettings } from '@/types/perAccountSettings';
import { buildOutgoingBodies, composeBodyText, previewHtml, type OutgoingBodies } from './composeBody';
import { bareAddress, parseAddress, splitAddresses } from './addressList';
import { getComposeIdentity } from './composePreferences';
import { getTokenForAccount } from '@/lib/api/client';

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
  const shared = snapshot.from?.sharedAddress;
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
    fromName: shared ?? me.name,
    fromAddress: shared ?? me.email,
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
    contacts.addContact({ name: parseAddress(entry).name || email, email, groups: [], source: 'mail' });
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

/** Reopens the compose window with a message that could not go out (unless another is open). */
function reopenCompose(snapshot: ComposeSnapshot): void {
  if (useComposeStore.getState().isOpen) return;
  useComposeStore.setState({
    ...snapshot,
    isOpen: true,
    isMinimized: false,
    draftStatus: 'idle',
    draftCountdown: 3,
    isAttaching: false,
    edited: true,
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
  // Sent by another signed-in account, or as a shared mailbox: its copy lands in
  // that mailbox's Sent, the original and the draft belong to this account.
  const sender = snapshot.from;
  const otherAccount = sender && sender.accountId !== accountId ? sender.accountId : undefined;
  const asOther = Boolean(otherAccount || sender?.sharedAddress);
  if (asOther) {
    // Sent as a shared mailbox of this account, the server removes the draft.
    if (snapshot.draftId && !otherAccount) {
      const drafts = findRegisteredSpecialFolder('Drafts', accountId);
      if (drafts) useMailStore.getState().removeEmailFromFolder(drafts.id, snapshot.draftId);
    }
  } else {
    showInSent(sentPreview(snapshot, bodies, accountId), snapshot.draftId);
  }
  if (prefs.autoAddOutgoingToCollected) collectRecipients(snapshot);

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    if (asOther) {
      reopenCompose(snapshot);
      toast({ title: 'Not sent', description: 'You are offline. Send it again when you reconnect.', type: 'error' });
      return;
    }
    queueInOutbox(snapshot, bodies);
    toast({ title: 'Queued in Outbox', description: 'You are offline. It will send when you reconnect.', type: 'warning' });
    return;
  }

  try {
    // Without its own session the request would go out as whichever mailbox the shared cookie belongs to.
    if (otherAccount && !getTokenForAccount({ accountId: otherAccount })) {
      throw new Error('That account is not signed in here any more. Sign in to it again, then send.');
    }
    const to = splitAddresses(snapshot.to);
    const cc = splitAddresses(snapshot.cc);
    const bcc = splitAddresses(snapshot.bcc);
    const res = await emailsApi.sendEmail(
      {
      to: to.length ? to : snapshot.to,
      cc: cc.length ? cc : undefined,
      bcc: bcc.length ? bcc : undefined,
      subject: snapshot.subject || '(No subject)',
      ...bodies,
      attachments: await toOutgoingAttachments(snapshot.attachments),
      replyToMessageId: snapshot.inReplyTo,
      references: snapshot.references,
      // The original and the draft are this account's folders; another account can't reach them.
      replyTo: otherAccount ? undefined : replyToOf(snapshot),
      draftUid: otherAccount ? undefined : draftUidOf(snapshot.draftId),
      from: sender?.sharedAddress,
      },
      otherAccount
    );
    if (!res.success) throw new Error(res.message);
    toast({ title: 'Message sent', description: res.message || 'Email sent successfully', type: 'success' });
    return { messageId: res.messageId };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to send.';
    // The Outbox sends as the active account, so mail meant to go out as someone else isn't queued there.
    if (asOther) {
      reopenCompose(snapshot);
      toast({ title: 'Not sent', description: message, type: 'error' });
      return;
    }
    queueInOutbox(snapshot, bodies, message);
    toast({ title: 'Saved to Outbox', description: `${message} Retry from the Outbox queue.`, type: 'error' });
  }
}
