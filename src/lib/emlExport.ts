import { MailMessage, MailMessageMetadata } from '@/types';
import { saveBlob, safeFileName } from '@/lib/export/download';
import { fetchMessageForExport } from '@/lib/export/messageBytes';

type ExportableMessage = MailMessage | MailMessageMetadata;

export interface MessageBody {
  bodyHtml?: string;
  bodyText?: string;
}

/** An attachment's bytes, as downloaded from the server. */
export interface EmlAttachment {
  fileName: string;
  contentType: string;
  data: Uint8Array;
  contentId?: string | null;
  inline?: boolean;
}

const CRLF = '\r\n';

function bytesBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

const utf8Base64 = (text: string) => bytesBase64(new TextEncoder().encode(text));

/** Base64 body wrapped at 76 characters (RFC 2045). */
function base64Lines(data: string | Uint8Array): string {
  const encoded = typeof data === 'string' ? utf8Base64(data) : bytesBase64(data);
  return (encoded.match(/.{1,76}/g) ?? ['']).join(CRLF);
}

const newBoundary = () => `----=_AirSend_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;

/** RFC 2047 encoded-word for header values that are not plain ASCII. */
function encodeHeader(value: string): string {
  const clean = value.replace(/[\r\n]+/g, ' ');
  return /^[\x00-\x7f]*$/.test(clean) ? clean : `=?UTF-8?B?${utf8Base64(clean)}?=`;
}

function addressHeader(name: string | undefined, address: string): string {
  return name && name !== address ? `${encodeHeader(`"${name.replace(/"/g, "'")}"`)} <${address}>` : `<${address}>`;
}

function htmlToText(html: string): string {
  return html
    .replace(/<(br|\/p|\/div|\/li|\/tr|\/h\d)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function messageIdOf(email: ExportableMessage): string {
  const header = email.messageIdHeader?.trim();
  if (header) return header.startsWith('<') ? header : `<${header}>`;
  return `<${email.id}.${new Date(email.date).getTime() || Date.now()}@airsend.local>`;
}

/** RFC 5987 percent-encoding (encodeURIComponent leaves ' ( ) * as they are). */
const rfc5987 = (value: string) =>
  encodeURIComponent(value).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/** Content-Disposition with an RFC 2231 UTF-8 file name when it is not plain ASCII. */
function dispositionHeader(attachment: EmlAttachment): string {
  const name = attachment.fileName.replace(/[\r\n]+/g, ' ') || 'attachment';
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, '_');
  const extended = /^[\x20-\x7e]*$/.test(name) ? '' : `; filename*=UTF-8''${rfc5987(name)}`;
  return `Content-Disposition: ${attachment.inline ? 'inline' : 'attachment'}; filename="${ascii}"${extended}`;
}

function attachmentPart(attachment: EmlAttachment): string[] {
  const mediaType = (attachment.contentType || '').split(';')[0].trim();
  const type = /^[\w.+-]+\/[\w.+-]+$/.test(mediaType) ? mediaType : 'application/octet-stream';
  const cid = attachment.contentId?.replace(/^<|>$/g, '').replace(/[\r\n<>]+/g, '');
  return [
    `Content-Type: ${type}; name="${encodeHeader(attachment.fileName || 'attachment').replace(/"/g, "'")}"`,
    'Content-Transfer-Encoding: base64',
    dispositionHeader(attachment),
    ...(cid ? [`Content-ID: <${cid}>`] : []),
    '',
    base64Lines(attachment.data),
  ];
}

/** The text / html content: a single text part, or multipart/alternative. */
function contentPart(text: string, html: string): string[] {
  const textPart = ['Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', base64Lines(text)];
  if (!html) return textPart;
  const boundary = newBoundary();
  return [
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    ...textPart,
    `--${boundary}`,
    'Content-Type: text/html; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    base64Lines(html),
    `--${boundary}--`,
  ];
}

/**
 * Builds an RFC 5322 message (UTF-8, base64) from a message's metadata, its
 * fetched body and, when given, its attachments (as multipart/mixed). Used
 * when the server cannot provide the original source.
 */
export function buildEmlMessage(email: ExportableMessage, body: MessageBody = {}, attachments: EmlAttachment[] = []): string {
  const html = body.bodyHtml || (email as MailMessage).bodyHtml || '';
  const text = body.bodyText || (email as MailMessage).bodyText || (html ? htmlToText(html) : email.preview || '');
  const date = new Date(email.date);

  const headers = [
    `From: ${addressHeader(email.fromName, email.fromAddress)}`,
    email.to ? `To: ${encodeHeader(email.to)}` : '',
    email.cc ? `Cc: ${encodeHeader(email.cc)}` : '',
    email.replyTo ? `Reply-To: ${encodeHeader(email.replyTo)}` : '',
    `Subject: ${encodeHeader(email.subject || '(No subject)')}`,
    `Date: ${(Number.isNaN(date.getTime()) ? new Date() : date).toUTCString()}`,
    `Message-ID: ${messageIdOf(email)}`,
    email.inReplyTo ? `In-Reply-To: ${email.inReplyTo}` : '',
    email.references ? `References: ${email.references}` : '',
    'MIME-Version: 1.0',
  ].filter(Boolean);

  const content = contentPart(text, html);
  if (attachments.length === 0) return [...headers, ...content, ''].join(CRLF);

  const boundary = newBoundary();
  return [
    ...headers,
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    ...content,
    ...attachments.flatMap((attachment) => [`--${boundary}`, ...attachmentPart(attachment)]),
    `--${boundary}--`,
    '',
  ].join(CRLF);
}

export function emlFileName(email: ExportableMessage): string {
  return `${safeFileName(email.subject)}.eml`;
}

/**
 * Downloads the message as .eml: the original source from the server
 * (attachments included), or a rebuilt message with its attachments when the
 * source is not available.
 */
export async function downloadMessageAsEml(email: ExportableMessage): Promise<{ incomplete: boolean }> {
  const { bytes, incomplete } = await fetchMessageForExport(email);
  saveBlob(new Blob([bytes as BlobPart], { type: 'message/rfc822' }), emlFileName(email));
  return { incomplete };
}
