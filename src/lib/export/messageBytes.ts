import { emailsApi } from '@/lib/api';
import type { MailAttachment, MailMessage, MailMessageMetadata } from '@/types';
import { buildEmlMessage, type EmlAttachment, type MessageBody } from '@/lib/emlExport';
import { ExportCancelledError } from './collectMessages';

type ExportableMessage = MailMessage | MailMessageMetadata;

export interface ExportedMessage {
  /** A complete RFC 822 message. */
  bytes: Uint8Array;
  /** True when the body or an attachment could not be fetched and is missing. */
  incomplete: boolean;
}

async function loadBody(
  message: ExportableMessage
): Promise<{ body: MessageBody; attachments: MailAttachment[]; failed: boolean }> {
  const loaded = message as MailMessage;
  try {
    const fetched = await emailsApi.getEmailBody(message.id, message.folderId);
    const body = {
      bodyHtml: fetched.bodyHtml || loaded.bodyHtml,
      bodyText: fetched.bodyText || loaded.bodyText,
    };
    const attachments = (fetched.attachments ?? loaded.attachments ?? []) as MailAttachment[];
    return { body, attachments, failed: !body.bodyHtml && !body.bodyText };
  } catch {
    const known = Boolean(loaded.bodyHtml || loaded.bodyText);
    const body = known ? { bodyHtml: loaded.bodyHtml, bodyText: loaded.bodyText } : { bodyText: message.preview };
    return { body, attachments: loaded.attachments ?? [], failed: !known };
  }
}

async function loadAttachment(message: ExportableMessage, attachment: MailAttachment): Promise<EmlAttachment | null> {
  const part = attachment.part ?? attachment.id?.replace(/^att-/, '');
  if (!part) return null;
  try {
    const blob = await emailsApi.downloadAttachment(message.folderId, message.id, part);
    return {
      fileName: attachment.fileName,
      contentType: attachment.contentType || blob.type,
      data: new Uint8Array(await blob.arrayBuffer()),
      contentId: attachment.contentId,
      inline: attachment.isInline,
    };
  } catch {
    return null;
  }
}

/** Rebuilds the message from its body plus every attachment downloaded one by one. */
async function rebuildMessage(message: ExportableMessage, signal?: AbortSignal): Promise<ExportedMessage> {
  const { body, attachments, failed } = await loadBody(message);
  const downloaded: EmlAttachment[] = [];
  let missing = 0;
  for (const attachment of attachments) {
    if (signal?.aborted) throw new ExportCancelledError();
    const file = await loadAttachment(message, attachment);
    if (file) downloaded.push(file);
    else missing++;
  }
  const eml = buildEmlMessage(message, body, downloaded);
  return { bytes: new TextEncoder().encode(eml), incomplete: failed || missing > 0 };
}

/**
 * The message as an .eml for export: always the original source from the
 * server (exact bytes, attachments included; the endpoint streams messages of
 * any size). Only when that request fails is a message rebuilt from the body
 * and the attachments downloaded through the attachment API.
 * Throws ExportCancelledError when `signal` aborts.
 */
export async function fetchMessageForExport(message: ExportableMessage, signal?: AbortSignal): Promise<ExportedMessage> {
  try {
    const bytes = await emailsApi.getMessageSource(message.folderId, message.id, signal);
    if (bytes.length > 0) return { bytes, incomplete: false };
  } catch {
    if (signal?.aborted) throw new ExportCancelledError();
  }
  return rebuildMessage(message, signal);
}
