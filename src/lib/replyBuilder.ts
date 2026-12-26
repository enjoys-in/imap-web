import { MailMessage, MailMessageMetadata } from '@/types';
import { formatFullDateTime } from '@/lib/dateUtils';
import { QUOTE_STYLE, messageBodyToEditorHtml } from '@/lib/compose/composeBody';
import { escapeHtml, textToHtml } from '@/lib/compose/htmlText';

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
  /** The writer's address, left out of Reply all. */
  myEmail?: string;
  /** Signature HTML, added under the new text when non-empty. */
  signature?: string;
  /** Replies only: include the original below a separator. Forwards always include it. */
  quoteOriginal?: boolean;
}

type Original = MailMessageMetadata | MailMessage;

export function prefixSubject(prefix: string, subject: string): string {
  const s = subject.trim();
  return s.toLowerCase().startsWith(prefix.toLowerCase()) ? s : `${prefix} ${s}`;
}

export function formatAddress(name: string, email: string): string {
  return name.trim() ? `${name} <${email}>` : email;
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
  return `<div class="airsend-quoted"><br>${quoteHeader(msg)}<br><blockquote type="cite" style="${QUOTE_STYLE}">${originalBody(msg)}</blockquote></div>`;
}

const BLANK_LINE = '<div><br></div>';

const addressOf = (entry: string): string => (/<([^>]+)>/.exec(entry)?.[1] ?? entry).trim().toLowerCase();

/** Reply-all recipients: the sender plus every To, minus me and duplicates. */
function replyAllRecipients(replyTarget: string, original: Original, myEmail: string): string {
  const me = myEmail.trim().toLowerCase();
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of [replyTarget, ...(original.to?.split(',') ?? [])]) {
    const trimmed = entry.trim();
    const address = addressOf(trimmed);
    if (!trimmed || (me && address === me) || seen.has(address)) continue;
    seen.add(address);
    out.push(trimmed);
  }
  return out.join(', ');
}

function withoutMe(list: string | undefined, myEmail: string): string {
  const me = myEmail.trim().toLowerCase();
  return (list ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry && (!me || addressOf(entry) !== me))
    .join(', ');
}

export function buildComposeSeed(
  mode: ComposeMode,
  original?: Original | null,
  options: ComposeSeedOptions = {}
): ComposeSeed {
  const { myEmail = '', signature = '', quoteOriginal = true } = options;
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
      inReplyTo: original.inReplyTo,
      references: original.references,
    };
  }

  const quoted = quotedOriginalHtml(original);
  const opening = BLANK_LINE + signHtml;
  const refs = [original.references, original.messageIdHeader].filter(Boolean).join(' ').trim() || null;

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

  const replyTarget = original.replyTo || formatAddress(original.fromName, original.fromAddress);
  const body = `${opening}${quoteOriginal ? quoted : ''}`;
  const common = {
    subject: prefixSubject('RE:', original.subject),
    body,
    inReplyTo: original.messageIdHeader || null,
    references: refs,
  };

  if (mode === 'reply') return { to: replyTarget, cc: '', ...common };
  return {
    to: replyAllRecipients(replyTarget, original, myEmail),
    cc: withoutMe(original.cc, myEmail),
    ...common,
  };
}
