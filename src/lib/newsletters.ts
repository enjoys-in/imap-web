import type { MailMessageMetadata } from '@/types';
import { emailsApi } from '@/lib/api';
import type { SenderTabRules } from '@/lib/inboxTabs';
import { classifyEmail } from '@/lib/mailClassifier';
import { detectUnsubscribe, type DetectedUnsubscribe } from '@/lib/unsubscribeParser';

export interface NewsletterSender {
  address: string;
  name: string;
  count: number;
  unreadCount: number;
  /** Average messages per week over the span we have. */
  perWeek: number;
  lastReceived: string;
  /** Last time one of its messages was read (approximated by the newest read message). */
  lastOpened: string | null;
  latest: MailMessageMetadata;
}

const WEEK_MS = 7 * 86_400_000;

/** Groups newsletter / mailing-list mail by sender, busiest first. */
export function groupNewsletterSenders(
  messages: readonly MailMessageMetadata[],
  overrides: SenderTabRules = {}
): NewsletterSender[] {
  const bySender = new Map<string, MailMessageMetadata[]>();
  for (const m of messages) {
    const address = (m.fromAddress || '').toLowerCase();
    if (!address) continue;
    const listed = Boolean((m as unknown as { listUnsubscribe?: string }).listUnsubscribe);
    if (!listed && classifyEmail(m, overrides) !== 'newsletters') continue;
    const list = bySender.get(address);
    if (list) list.push(m);
    else bySender.set(address, [m]);
  }

  return [...bySender.entries()]
    .map(([address, list]) => {
      const sorted = [...list].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      const newest = new Date(sorted[0].date).getTime();
      const oldest = new Date(sorted[sorted.length - 1].date).getTime();
      const weeks = Math.max(1, (newest - oldest) / WEEK_MS);
      const read = sorted.find((m) => m.isRead);
      return {
        address,
        name: sorted[0].fromName || address,
        count: sorted.length,
        unreadCount: sorted.filter((m) => !m.isRead).length,
        perWeek: Math.round((sorted.length / weeks) * 10) / 10,
        lastReceived: sorted[0].date,
        lastOpened: read ? read.date : null,
        latest: sorted[0],
      };
    })
    .sort((a, b) => b.count - a.count);
}

/** First http(s) or mailto target in a List-Unsubscribe header value. */
export function parseListUnsubscribe(value: string | null | undefined, senderName: string): DetectedUnsubscribe | null {
  if (!value) return null;
  const targets = [...value.matchAll(/<([^>]+)>/g)].map((m) => m[1].trim());
  const http = targets.find((t) => /^https?:\/\//i.test(t));
  if (http) return { type: 'http', target: http, senderName };
  const mailto = targets.find((t) => /^mailto:/i.test(t));
  return mailto ? { type: 'mailto', target: mailto, senderName } : null;
}

function headerValue(raw: unknown, name: string): string | null {
  if (!raw) return null;
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    const entry = Object.entries(raw as Record<string, unknown>).find(([k]) => k.toLowerCase() === name);
    if (entry) return String(entry[1] ?? '');
  }
  const text = String((raw as { headers?: unknown })?.headers ?? raw).replace(/\r?\n[ \t]+/g, ' ');
  const line = text.split(/\r?\n/).find((l) => l.toLowerCase().startsWith(`${name}:`));
  return line ? line.slice(name.length + 1).trim() : null;
}

/** How to unsubscribe from a message: its List-Unsubscribe header first, then links in the body. */
export async function resolveUnsubscribe(message: MailMessageMetadata): Promise<DetectedUnsubscribe | null> {
  const sender = message.fromName || message.fromAddress;
  try {
    const headers = await emailsApi.fetchHeaders(message.folderId, message.uid || message.id, ['list-unsubscribe']);
    const fromHeader = parseListUnsubscribe(headerValue(headers, 'list-unsubscribe'), sender);
    if (fromHeader) return fromHeader;
  } catch {
    // Fall through to the body.
  }
  try {
    const body = await emailsApi.getEmailBody(message.id, message.folderId);
    return detectUnsubscribe(message.fromAddress, message.fromName, body?.bodyHtml, body?.bodyText);
  } catch {
    return null;
  }
}

/** Opens the unsubscribe page, or the mail client for a mailto: request. */
export function openUnsubscribe(info: DetectedUnsubscribe): void {
  if (info.type === 'mailto') window.location.href = info.target;
  else window.open(info.target, '_blank', 'noopener,noreferrer');
}
