import { isSocialSender, tabForSender, type InboxTabId, type SenderTabRules } from '@/lib/inboxTabs';
import type { MailMessage, MailMessageMetadata } from '@/types';

const RECEIPT_RE = /\b(invoice|receipt|order confirmation|payment received|billing|statement|your order|shipped|delivery)\b/i;
const NEWSLETTER_RE = /\b(newsletter|digest|unsubscribe|weekly update|roundup|substack|editorial|edition)\b/i;
const PROMOTION_RE = /\b\d{1,3}\s?% (?:off|discount|cashback)|\b(?:promo(?:tion)?s? codes?|coupons?|discount codes?|flash sale|mega sale|clearance|black friday|cyber monday|limited[- ]time offer|offer (?:ends|expires)|exclusive (?:offer|deal)s?|special offers?|best deals|deals? of the (?:day|week)|free shipping|shop now|buy one,? get one|save up to)\b/i;
const PROMOTION_SENDER_RE = /^(?:marketing|promo(?:tion)?s?|offers?|deals)@|@(?:marketing|promo(?:tion)?s?|offers?|deals)\./i;
const PURCHASE_RE = /\b(?:invoice|receipt|order confirm|payment received|has shipped|out for delivery)/i;
const REPLY_RE = /^\s*(?:re|fwd?)\s*:/i;
const NOTIFICATION_RE = /\b(no-?reply|noreply|notification|alert|verification code|otp|security alert|password reset|sign-in|ci\/cd|github|gitlab|jira|slack|linear)\b/i;

export function classifyEmail(
  email: MailMessageMetadata | MailMessage,
  rules: SenderTabRules = {}
): InboxTabId {
  const addr = (email.fromAddress || '').toLowerCase();
  const assigned = tabForSender(addr, rules);
  if (assigned) return assigned;
  if (isSocialSender(addr)) return 'social';

  const text = `${email.subject || ''} ${email.preview || ''}`;
  const sender = `${email.fromName || ''} ${addr}`;

  const subject = email.subject || '';
  const isPromotion = PROMOTION_SENDER_RE.test(addr) || (PROMOTION_RE.test(text) && !REPLY_RE.test(subject));
  if (isPromotion && !PURCHASE_RE.test(subject)) return 'promotions';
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
