/**
 * Blocked / safe sender matching for the junk filter. Entries are a full
 * address ("a@b.com"), "@domain.com" or a bare domain ("domain.com", which
 * also covers its subdomains).
 */

const ADDRESS = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const DOMAIN = /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/;

/** Lower-cased list entry, or null when it is neither an address nor a domain. */
export function normalizeSenderEntry(raw: string): string | null {
  const value = (/<([^>]+)>/.exec(raw)?.[1] ?? raw).trim().toLowerCase();
  if (ADDRESS.test(value)) return value;
  const domain = value.replace(/^@/, '');
  return DOMAIN.test(domain) ? `@${domain}` : null;
}

export function senderMatches(entry: string, address: string): boolean {
  const addr = address.trim().toLowerCase();
  if (!addr) return false;
  if (!entry.startsWith('@')) return addr === entry;
  const domain = entry.slice(1);
  const at = addr.lastIndexOf('@');
  const host = at >= 0 ? addr.slice(at + 1) : '';
  return host === domain || host.endsWith(`.${domain}`);
}

export const listMatches = (list: readonly string[], address: string): boolean =>
  list.some((entry) => senderMatches(entry, address));

export type JunkVerdict = 'safe' | 'blocked' | 'notSafeListed' | 'none';

export interface JunkCheckInput {
  blockedSenders: readonly string[];
  safeSenders: readonly string[];
  trustContacts: boolean;
  safeSendersOnly: boolean;
  /** Lower-cased People addresses. */
  contacts: ReadonlySet<string>;
}

/** What the junk filter makes of a sender. Safe always wins over blocked. */
export function junkVerdict(address: string, input: JunkCheckInput): JunkVerdict {
  const addr = address.trim().toLowerCase();
  if (listMatches(input.safeSenders, addr) || (input.trustContacts && input.contacts.has(addr))) return 'safe';
  if (listMatches(input.blockedSenders, addr)) return 'blocked';
  if (input.safeSendersOnly) return 'notSafeListed';
  return 'none';
}
