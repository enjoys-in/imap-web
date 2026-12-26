import type { MailMessage, MailMessageMetadata } from '@/types';

export type InboxCategory = 'primary' | 'newsletters' | 'notifications' | 'receipts';

const RECEIPT_RE = /\b(invoice|receipt|order confirmation|payment received|billing|statement|your order|shipped|delivery)\b/i;
const NEWSLETTER_RE = /\b(newsletter|digest|unsubscribe|weekly update|roundup|substack|editorial|edition)\b/i;
const NOTIFICATION_RE = /\b(no-?reply|noreply|notification|alert|verification code|otp|security alert|password reset|sign-in|ci\/cd|github|gitlab|jira|slack|linear)\b/i;

export function classifyEmail(
  email: MailMessageMetadata | MailMessage,
  overrides: Record<string, InboxCategory> = {}
): InboxCategory {
  const addr = (email.fromAddress || '').toLowerCase();
  if (addr && overrides[addr]) return overrides[addr];

  const text = `${email.subject || ''} ${email.preview || ''}`;
  const sender = `${email.fromName || ''} ${addr}`;

  if (RECEIPT_RE.test(text) || /\b(billing|receipts|orders|invoices)@/i.test(addr)) {
    return 'receipts';
  }
  if (NEWSLETTER_RE.test(text) || /\b(news|newsletter|digest|updates)@/i.test(addr)) {
    return 'newsletters';
  }
  if (NOTIFICATION_RE.test(sender) || NOTIFICATION_RE.test(email.subject || '')) {
    return 'notifications';
  }
  return 'primary';
}
