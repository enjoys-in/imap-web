import { emailsApi } from '@/lib/api';
import { parseAddress } from '@/lib/compose/addressList';
import { isServerMessageId } from '@/lib/messageKey';
import type { MailMessage, MailMessageMetadata } from '@/types';

const LOAD_TIMEOUT_MS = 15_000;

export interface OriginalMessage {
  message: MailMessage;
  hasBody: boolean;
  hasRecipients: boolean;
}

export const needsOriginal = (message: MailMessageMetadata | MailMessage): boolean => isServerMessageId(message.id);

const timeout = (ms: number): Promise<never> =>
  new Promise((_, reject) => setTimeout(() => reject(new Error('The original message took too long to load.')), ms));

export async function loadOriginal(message: MailMessageMetadata | MailMessage): Promise<OriginalMessage> {
  const known: MailMessage = message;
  try {
    const loaded = await Promise.race([
      emailsApi.getEmailBody(message.id, message.folderId, { withHeaders: true }),
      timeout(LOAD_TIMEOUT_MS),
    ]);
    const { headers } = loaded;
    const sender = parseAddress(headers?.from ?? '');
    const isSender = sender.email.toLowerCase() === known.fromAddress?.toLowerCase();
    return {
      hasBody: true,
      hasRecipients: Boolean(headers),
      message: {
        ...known,
        fromName: (isSender && sender.name) || known.fromName,
        bodyHtml: loaded.bodyHtml || known.bodyHtml,
        bodyText: loaded.bodyText || known.bodyText,
        to: headers?.to || known.to,
        cc: headers?.cc || known.cc,
        replyTo: headers?.replyTo || known.replyTo,
      },
    };
  } catch {
    return { message: known, hasBody: Boolean(known.bodyHtml || known.bodyText), hasRecipients: false };
  }
}
