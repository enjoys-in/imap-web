export type InboxCategory = 'primary' | 'social' | 'promotions' | 'newsletters' | 'notifications' | 'receipts';
export type CustomTabId = `custom-${string}`;
export type InboxTabId = InboxCategory | CustomTabId;
export type SenderTabRules = Record<string, InboxTabId>;

export interface InboxTab<Id extends InboxTabId = InboxTabId> {
  id: Id;
  label: string;
}

export interface BuiltInTab extends InboxTab<InboxCategory> {
  color: string;
}

export type CustomInboxTab = InboxTab<CustomTabId>;

export interface InboxTabSettings {
  customTabs: CustomInboxTab[];
  senderRules: SenderTabRules;
  showTags: boolean;
}

export const TAB_LABEL_MAX = 24;
export const CUSTOM_TABS_MAX = 30;
export const EMPTY_TAB_SETTINGS: InboxTabSettings = { customTabs: [], senderRules: {}, showTags: true };

export const BUILT_IN_TABS: readonly BuiltInTab[] = [
  { id: 'primary', label: 'Primary', color: '#0078d4' },
  { id: 'social', label: 'Social', color: '#2563eb' },
  { id: 'promotions', label: 'Promotions', color: '#d83b01' },
  { id: 'newsletters', label: 'Newsletters', color: '#107c41' },
  { id: 'notifications', label: 'Notifications', color: '#8764b8' },
  { id: 'receipts', label: 'Receipts', color: '#038387' },
];

const CUSTOM_TAB_COLORS = ['#c239b3', '#986f0b', '#0e7490', '#a4262c', '#5c2d91', '#498205'] as const;

export function tagForTab(id: InboxTabId, customTabs: readonly CustomInboxTab[]): { label: string; color: string } | null {
  const builtIn = BUILT_IN_TABS.find((tab) => tab.id === id);
  if (builtIn) return builtIn;
  const index = customTabs.findIndex((tab) => tab.id === id);
  return index < 0 ? null : { label: customTabs[index].label, color: CUSTOM_TAB_COLORS[index % CUSTOM_TAB_COLORS.length] };
}

export function validTabSettings({ customTabs, senderRules, showTags }: InboxTabSettings): InboxTabSettings {
  const known = new Set<InboxTabId>([...BUILT_IN_TABS, ...customTabs].map((tab) => tab.id));
  const rules = Object.entries(senderRules).filter(([key, tab]) => normalizeSenderPattern(key) === key && known.has(tab));
  return { customTabs, senderRules: Object.fromEntries(rules), showTags };
}

export function mergeTabSettings(local: InboxTabSettings, saved: InboxTabSettings): InboxTabSettings {
  const savedIds = new Set(saved.customTabs.map((tab) => tab.id));
  const added = local.customTabs.filter((tab) => !savedIds.has(tab.id));
  return validTabSettings({
    customTabs: [...saved.customTabs, ...added].slice(0, CUSTOM_TABS_MAX),
    senderRules: { ...local.senderRules, ...saved.senderRules },
    showTags: saved.showTags,
  });
}

const SOCIAL_DOMAINS: ReadonlySet<string> = new Set([
  'facebook.com', 'facebookmail.com', 'instagram.com', 'threads.net', 'whatsapp.com', 'linkedin.com',
  'twitter.com', 'x.com', 'tiktok.com', 'pinterest.com', 'reddit.com', 'redditmail.com', 'youtube.com',
  'snapchat.com', 'discord.com', 'discordapp.com', 'telegram.org', 'tumblr.com', 'quora.com',
]);

const DOMAIN_RE = /^(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+[\p{L}\p{N}-]{2,}$/u;
const LOCAL_PART_RE = /^[^\s@*,;<>]+$/;

export function normalizeSenderPattern(input: string): string | null {
  const text = input.trim().toLowerCase().replace(/^\*(?=@)/, '').replace(/^@?\*\./, '@');
  const at = text.lastIndexOf('@');
  const domain = text.slice(at + 1);
  if (!DOMAIN_RE.test(domain)) return null;
  if (at <= 0) return `@${domain}`;
  const local = text.slice(0, at);
  return LOCAL_PART_RE.test(local) ? `${local}@${domain}` : null;
}

export const describeSenderPattern = (pattern: string): string => (pattern.startsWith('@') ? `*${pattern}` : pattern);

export function parseSenderPatterns(input: string): { patterns: string[]; invalid: string[] } {
  const patterns = new Set<string>();
  const invalid: string[] = [];
  for (const part of input.split(/[\s,;]+/).filter(Boolean)) {
    const pattern = normalizeSenderPattern(part);
    if (pattern) patterns.add(pattern);
    else invalid.push(part);
  }
  return { patterns: [...patterns], invalid };
}

function domainAndParents(address: string): string[] {
  const labels = address.slice(address.lastIndexOf('@') + 1).split('.');
  return labels.slice(0, -1).map((_, index) => labels.slice(index).join('.'));
}

export function tabForSender(address: string, rules: SenderTabRules): InboxTabId | null {
  const sender = address.trim().toLowerCase();
  if (!sender) return null;
  if (rules[sender]) return rules[sender];
  const match = domainAndParents(sender).find((domain) => rules[`@${domain}`]);
  return match ? rules[`@${match}`] : null;
}

export const isSocialSender = (address: string): boolean =>
  domainAndParents(address.trim().toLowerCase()).some((domain) => SOCIAL_DOMAINS.has(domain));
