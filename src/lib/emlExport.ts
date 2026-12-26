import { MailMessage, MailMessageMetadata } from '@/types';
import { emailsApi } from '@/lib/api';
import { saveBlob, safeFileName } from '@/lib/export/download';

type ExportableMessage = MailMessage | MailMessageMetadata;

export interface MessageBody {
  bodyHtml?: string;
  bodyText?: string;
}

const CRLF = '\r\n';

function utf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/** Base64 body wrapped at 76 characters (RFC 2045). */
function base64Lines(text: string): string {
  return (utf8Base64(text).match(/.{1,76}/g) ?? ['']).join(CRLF);
}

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

/**
 * Builds an RFC 5322 message (multipart/alternative, UTF-8, base64) from a
 * message's metadata and its fetched body. Attachments are not included.
 */
export function buildEmlMessage(email: ExportableMessage, body: MessageBody = {}): string {
  const html = body.bodyHtml || (email as MailMessage).bodyHtml || '';
  const text = body.bodyText || (email as MailMessage).bodyText || (html ? htmlToText(html) : email.preview || '');
  const boundary = `----=_AirSend_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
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

  const textPart = ['Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64', '', base64Lines(text)];
  if (!html) return [...headers, ...textPart].join(CRLF) + CRLF;

  return [
    ...headers,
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
    '',
  ].join(CRLF);
}

export function emlFileName(email: ExportableMessage): string {
  return `${safeFileName(email.subject)}.eml`;
}

/** Downloads a message whose body is already known (or passed in). */
export function exportEmailToEml(email: ExportableMessage, bodyHtml?: string, bodyText?: string): void {
  const eml = buildEmlMessage(email, { bodyHtml, bodyText });
  saveBlob(new Blob([eml], { type: 'message/rfc822' }), emlFileName(email));
}

/** Fetches the body when it is not loaded yet, then downloads the .eml. */
export async function downloadMessageAsEml(email: ExportableMessage): Promise<void> {
  const loaded = email as MailMessage;
  const body: MessageBody =
    loaded.bodyHtml || loaded.bodyText
      ? { bodyHtml: loaded.bodyHtml, bodyText: loaded.bodyText }
      : await emailsApi.getEmailBody(email.id, email.folderId);
  exportEmailToEml(email, body.bodyHtml, body.bodyText);
}
