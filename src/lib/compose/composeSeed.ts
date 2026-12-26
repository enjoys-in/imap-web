import { buildComposeSeed, type ComposeMode, type ComposeSeed } from '@/lib/replyBuilder';
import type { MailMessage, MailMessageMetadata } from '@/types';
import { findSession } from '@/lib/accounts/sessionVault';
import { quotableHtml } from './quotedBody';
import { useMailStore } from '@/stores/useMailStore';
import {
  getComposeIdentity,
  getComposePreferences,
  getAutoSignature,
  mergeAddresses,
} from './composePreferences';

const writerAddresses = (accountId: string): string[] =>
  [getComposeIdentity().email, findSession({ accountId })?.email ?? ''].filter(Boolean);

function withQuotableBody<T extends MailMessageMetadata | MailMessage>(message: T, keepRemoteImages: boolean): T {
  if (!('bodyHtml' in message) || !message.bodyHtml) return message;
  return { ...message, bodyHtml: quotableHtml(message.bodyHtml, message.fromAddress ?? '', keepRemoteImages) };
}

/**
 * A compose seed that follows the account's settings: its default signature
 * for new mail and (if Composition allows) replies/forwards, quoting, and
 * always-Cc/Bcc.
 */
export function seedWithPreferences(
  mode: Exclude<ComposeMode, 'editDraft'>,
  original?: MailMessageMetadata | MailMessage | null,
  text?: string
): ComposeSeed & { bcc: string } {
  const accountId = original?.accountId || useMailStore.getState().selectedAccountId;
  const prefs = getComposePreferences(accountId);
  const wantsSignature =
    mode === 'new' ||
    (mode === 'forward' ? prefs.includeSignatureForForwards : prefs.includeSignatureForReplies);

  const seed = buildComposeSeed(mode, original && withQuotableBody(original, mode === 'forward'), {
    text,
    myEmails: writerAddresses(accountId),
    signature: wantsSignature ? getAutoSignature(accountId, mode === 'new' ? 'new' : 'reply') : '',
    quoteOriginal: prefs.autoQuoteOnReply,
  });

  return {
    ...seed,
    cc: mergeAddresses(seed.cc, prefs.defaultCc),
    bcc: mergeAddresses(seed.bcc, prefs.defaultBcc),
  };
}
