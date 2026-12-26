import type { PushAudience } from '@/lib/api/handlers/push';
import type { NotificationAudience } from '@/stores/useGeneralSettingsStore';

export type { PushAudience };

export interface MailIdentity {
  email: string;
  name?: string;
}

/** What the notification rules need to know about one newly arrived message. */
export interface NewMailFacts {
  uid: number;
  from: string;
  to: string;
  cc: string;
  subject: string;
  preview: string;
  highPriority: boolean;
  /** Headers could not be read; rules let the message through rather than drop it. */
  unknown: boolean;
}

export interface InAppRules {
  audience: NotificationAudience;
  mentionsOnly: boolean;
}

export const toPushAudience = (audience: NotificationAudience | undefined): PushAudience =>
  audience === 'all' ? 'all' : 'direct';

/** Parses a raw RFC 5322 header block into lower-cased keys (folded lines joined). */
export function parseHeaderBlock(raw: string | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!raw) return out;
  const unfolded = raw.replace(/\r?\n[ \t]+/g, ' ');
  for (const line of unfolded.split(/\r?\n/)) {
    const colon = line.indexOf(':');
    if (colon <= 0) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    out[key] = out[key] ? `${out[key]}, ${value}` : value;
  }
  return out;
}

export function extractAddresses(value: string | null | undefined): string[] {
  return (value ?? '').match(/[^\s<>,;"'()]+@[^\s<>,;"'()]+/g)?.map((a) => a.toLowerCase()) ?? [];
}

/** X-Priority 1–2, Importance: high, Priority: urgent or X-MSMail-Priority: high. */
export function isHighPriority(headers: Record<string, string>): boolean {
  const xPriority = headers['x-priority']?.trim() ?? '';
  return (
    /^[12]\b/.test(xPriority) ||
    headers['importance']?.toLowerCase() === 'high' ||
    headers['priority']?.toLowerCase() === 'urgent' ||
    headers['x-msmail-priority']?.toLowerCase() === 'high'
  );
}

export function isAddressedTo(field: string, email: string): boolean {
  const me = email.trim().toLowerCase();
  return Boolean(me) && extractAddresses(field).includes(me);
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** "@First", "@First Last" or "@localpart" for the signed-in user. */
export function mentionTokens(identity: MailIdentity): string[] {
  const tokens = new Set<string>();
  const local = identity.email.split('@')[0]?.trim();
  if (local) tokens.add(local);
  const name = identity.name?.trim();
  if (name) {
    tokens.add(name);
    tokens.add(name.split(/\s+/)[0]);
  }
  return [...tokens].filter((t) => t.length >= 2);
}

export function mentionsUser(text: string, identity: MailIdentity): boolean {
  if (!text) return false;
  return mentionTokens(identity).some((token) =>
    new RegExp(`(^|[^\\w@])@${escapeRegExp(token)}(?![\\w-])`, 'i').test(text)
  );
}

export const isFromVip = (from: string, vipSenders: ReadonlySet<string>): boolean =>
  extractAddresses(from).some((address) => vipSenders.has(address));

function matchesAudience(
  audience: NotificationAudience,
  facts: NewMailFacts,
  identity: MailIdentity,
  vipSenders: ReadonlySet<string>
): boolean {
  switch (audience) {
    case 'direct':
      return isAddressedTo(facts.to, identity.email);
    case 'vip':
      return isFromVip(facts.from, vipSenders);
    case 'high_priority':
      return facts.highPriority;
    default:
      return true;
  }
}

/**
 * In-app banner rules: the message must match the chosen audience and, with
 * "mentions only", have the user on To/Cc or @mention them in the subject or preview.
 */
export function passesInAppRules(
  facts: NewMailFacts,
  rules: InAppRules,
  identity: MailIdentity | null,
  vipSenders: ReadonlySet<string>
): boolean {
  if (facts.unknown || !identity) return true;
  if (!matchesAudience(rules.audience, facts, identity, vipSenders)) return false;
  if (!rules.mentionsOnly) return true;
  return (
    isAddressedTo(`${facts.to}, ${facts.cc}`, identity.email) ||
    mentionsUser(`${facts.subject}\n${facts.preview}`, identity)
  );
}

export function passesPushAudience(
  facts: NewMailFacts,
  audience: PushAudience,
  identity: MailIdentity | null
): boolean {
  if (audience === 'all' || facts.unknown || !identity) return true;
  return isAddressedTo(facts.to, identity.email);
}

export const needsMailFacts = (inApp: InAppRules | null, push: PushAudience | null): boolean =>
  Boolean((inApp && (inApp.audience !== 'all' || inApp.mentionsOnly)) || push === 'direct');
