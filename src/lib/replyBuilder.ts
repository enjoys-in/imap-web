import { MailMessage, MailMessageMetadata } from '@/types';
import { formatFullDateTime } from '@/lib/dateUtils';
import { QUOTE_STYLE, messageBodyToEditorHtml } from '@/lib/compose/composeBody';
import { escapeHtml, textToHtml } from '@/lib/compose/htmlText';
import { bareAddress, formatAddress, splitAddresses, uniqueAddresses } from '@/lib/compose/addressList';

export type ComposeMode = 'new' | 'reply' | 'replyAll' | 'forward' | 'editDraft';

export interface ComposeSeed {
  to: string;
  cc: string;
  bcc?: string;
  subject: string;
  /** HTML for the rich compose editor. */
  body: string;
  inReplyTo?: string | null;
  references?: string | null;
}

export interface ComposeSeedOptions {
  /** The writer's addresses, left out of Reply all. */
  myEmails?: readonly string[];
  /** Plain text placed above the signature and the quoted original. */
  text?: string;
  /** Signature HTML, added under the new text when non-empty. */
  signature?: string;
  /** Replies only: include the original below a separator. Forwards always include it. */
  quoteOriginal?: boolean;
}

type Original = MailMessageMetadata | MailMessage;

const REPLY_PREFIX = /^re\s*:/i;
const FORWARD_PREFIX = /^fwd?\s*:/i;

export function prefixSubject(prefix: 'RE:' | 'FW:', subject: string | undefined): string {
  const s = (subject ?? '').trim();
  return (prefix === 'RE:' ? REPLY_PREFIX : FORWARD_PREFIX).test(s) ? s : `${prefix} ${s}`.trim();
}

/** The From/Sent/To/Cc/Subject block above a quoted original, as HTML. */
export function quoteHeader(msg: Original): string {
  const rows: [string, string][] = [
    ['From', formatAddress(msg.fromName, msg.fromAddress)],
    ['Sent', formatFullDateTime(msg.date)],
    ['To', msg.to],
  ];
  if (msg.cc) rows.push(['Cc', msg.cc]);
  rows.push(['Subject', msg.subject]);
  const lines = rows.map(([label, value]) => `<b>${label}:</b> ${escapeHtml(value ?? '')}`).join('<br>');
  return `<div style="border-top:1px solid #e1e1e1;padding-top:3pt">${lines}</div>`;
}

/** The original's body as HTML: its HTML part, else its text (or preview). */
const originalBody = (msg: Original): string => {
  const full = 'bodyText' in msg || 'bodyHtml' in msg ? messageBodyToEditorHtml(msg) : '';
  return full || textToHtml(msg.preview || '');
};

/** The quoted original under a reply or forward: header, then the original in a cite blockquote. */
export function quotedOriginalHtml(msg: Original): string {
  return `${QUOTE_OPENING}<br>${quoteHeader(msg)}<br><blockquote type="cite" style="${QUOTE_STYLE}">${originalBody(msg)}</blockquote></div>`;
}

const QUOTE_OPENING = '<div class="airsend-quoted">';

export function quotedPart(body: string): string {
  const at = body.indexOf(QUOTE_OPENING);
  return at < 0 ? '' : body.slice(at);
}

const BLANK_LINE = '<div><br></div>';

const referenceIds = (...values: unknown[]): string | null =>
  [...new Set(values.flat().join(' ').match(/<[^<>\s]+>/g) ?? [])].join(' ') || null;

interface ReplyRecipients {
  to: string;
  cc: string;
}

function replyRecipients(original: Original, all: boolean, myEmails: readonly string[]): ReplyRecipients {
  const mine = new Set(myEmails.map(bareAddress).filter(Boolean));
  const originalTo = splitAddresses(original.to);
  const replyTo = splitAddresses(original.replyTo);
  const sender = replyTo.length ? replyTo : [formatAddress(original.fromName, original.fromAddress)];
  const sentByMe = mine.has(bareAddress(original.fromAddress ?? ''));
  const target = uniqueAddresses(sentByMe && originalTo.length ? originalTo : sender);
  if (!all) return { to: target.join(', '), cc: '' };

  const others = uniqueAddresses([...target, ...originalTo], mine);
  const to = others.length ? others : target;
  const cc = uniqueAddresses(splitAddresses(original.cc), new Set([...mine, ...to.map(bareAddress)]));
  return { to: to.join(', '), cc: cc.join(', ') };
}

const draftParent = (draft: Original): string | null =>
  referenceIds(draft.inReplyTo, (draft as { in_reply_to?: string | null }).in_reply_to)?.split(' ')[0] ?? null;

export function buildComposeSeed(
  mode: ComposeMode,
  original?: Original | null,
  options: ComposeSeedOptions = {}
): ComposeSeed {
  const { myEmails = [], signature = '', quoteOriginal = true, text = '' } = options;
  const signHtml = signature.trim() ? `${BLANK_LINE}<div class="airsend-signature">${signature.trim()}</div>` : '';

  if (!original || mode === 'new') {
    return { to: '', cc: '', subject: '', body: signHtml ? BLANK_LINE + signHtml : '', inReplyTo: null, references: null };
  }

  if (mode === 'editDraft') {
    return {
      to: original.to,
      cc: original.cc || '',
      bcc: original.bcc || '',
      subject: original.subject,
      body: originalBody(original),
      inReplyTo: draftParent(original),
      references: referenceIds(original.references),
    };
  }

  const quoted = quotedOriginalHtml(original);
  const opening = (text ? textToHtml(text) : BLANK_LINE) + signHtml;
  const refs = referenceIds(original.references, original.messageIdHeader);

  if (mode === 'forward') {
    return {
      to: '',
      cc: '',
      subject: prefixSubject('FW:', original.subject),
      body: `${opening}${quoted}`,
      inReplyTo: null,
      references: refs,
    };
  }

  const body = `${opening}${quoteOriginal ? quoted : ''}`;
  const common = {
    subject: prefixSubject('RE:', original.subject),
    body,
    inReplyTo: original.messageIdHeader || null,
    references: refs,
  };

  return { ...replyRecipients(original, mode === 'replyAll', myEmails), ...common };
}
