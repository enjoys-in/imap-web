import { MailMessage, MailMessageMetadata } from '@/types';
import { formatFullDateTime } from '@/lib/dateUtils';

export type ComposeMode = 'new' | 'reply' | 'replyAll' | 'forward' | 'editDraft';

export interface ComposeSeed {
  to: string;
  cc: string;
  bcc?: string;
  subject: string;
  body: string;
  inReplyTo?: string | null;
  references?: string | null;
}

export interface ComposeSeedOptions {
  /** The writer's address, left out of Reply all. */
  myEmail?: string;
  /** Added under the new text when non-empty. */
  signature?: string;
  /** Replies only: include the original below a separator. Forwards always include it. */
  quoteOriginal?: boolean;
}

const SEPARATOR = '________________________________';

type Original = MailMessageMetadata | MailMessage;

export function prefixSubject(prefix: string, subject: string): string {
  const s = subject.trim();
  return s.toLowerCase().startsWith(prefix.toLowerCase()) ? s : `${prefix} ${s}`;
}

export function formatAddress(name: string, email: string): string {
  return name.trim() ? `${name} <${email}>` : email;
}

export function quoteHeader(msg: Original): string {
  const lines = [
    SEPARATOR,
    `From: ${formatAddress(msg.fromName, msg.fromAddress)}`,
    `Sent: ${formatFullDateTime(msg.date)}`,
    `To: ${msg.to}`,
  ];
  if (msg.cc) lines.push(`Cc: ${msg.cc}`);
  lines.push(`Subject: ${msg.subject}`, '');
  return lines.join('\n');
}

const originalBody = (msg: Original): string =>
  'bodyText' in msg && msg.bodyText ? msg.bodyText : msg.preview || '';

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
  const signText = signature.trim() ? `\n\n${signature.trim()}` : '';

  if (!original || mode === 'new') {
    return { to: '', cc: '', subject: '', body: signText, inReplyTo: null, references: null };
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

  const quoted = `\n\n${quoteHeader(original)}\n${originalBody(original)}`;
  const refs = [original.references, original.messageIdHeader].filter(Boolean).join(' ').trim() || null;

  if (mode === 'forward') {
    return {
      to: '',
      cc: '',
      subject: prefixSubject('FW:', original.subject),
      body: `${signText}${quoted}`,
      inReplyTo: null,
      references: refs,
    };
  }

  const replyTarget = original.replyTo || formatAddress(original.fromName, original.fromAddress);
  const body = `${signText}${quoteOriginal ? quoted : ''}`;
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
