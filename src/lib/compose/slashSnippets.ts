import type { EmailTemplate } from '@/stores/useEmailTemplatesStore';

/**
 * "/word" snippets typed in the compose body. Built-ins plus every email
 * template; each resolves to the text that replaces the "/word".
 */

export interface SnippetContext {
  /** First recipient's display name or local part, for {{name}}. */
  recipientName: string;
  senderName: string;
  /** The default signature as HTML. */
  signature: string;
  /** Free-time paragraph from the calendar (only computed for /meet). */
  meetingTimes: () => Promise<string>;
}

export interface SlashSnippet {
  trigger: string;
  label: string;
  description: string;
  /** True when `resolve` returns HTML; otherwise it returns plain text. */
  html?: boolean;
  resolve: (ctx: SnippetContext) => string | Promise<string>;
}

const BUILT_INS: readonly SlashSnippet[] = [
  {
    trigger: 'thanks',
    label: 'Thanks',
    description: 'A short thank-you',
    resolve: (c) => `Hi ${c.recipientName},\n\nThank you — I really appreciate it.\n\nBest,\n${c.senderName}`,
  },
  {
    trigger: 'intro',
    label: 'Introduction',
    description: 'Introduce yourself',
    resolve: (c) => `Hi ${c.recipientName},\n\nI'm ${c.senderName}. I'm reaching out because `,
  },
  { trigger: 'sig', label: 'Signature', description: 'Your default signature', html: true, resolve: (c) => c.signature },
  {
    trigger: 'meet',
    label: 'Meeting times',
    description: 'Free slots from your calendar',
    resolve: (c) => c.meetingTimes(),
  },
];

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);

/** Built-in snippets followed by templates (the {{name}} placeholder is filled in). */
export function buildSnippets(templates: readonly EmailTemplate[]): SlashSnippet[] {
  const taken = new Set(BUILT_INS.map((s) => s.trigger));
  const fromTemplates: SlashSnippet[] = [];
  for (const t of templates) {
    const trigger = slug(t.name);
    if (!trigger || taken.has(trigger)) continue;
    taken.add(trigger);
    fromTemplates.push({
      trigger,
      label: t.name,
      description: t.description || 'Template',
      resolve: (c) => t.body.replace(/\{\{\s*name\s*\}\}/gi, c.recipientName),
    });
  }
  return [...BUILT_INS, ...fromTemplates];
}

/** A "/query" ending at the caret, at the start of a word. */
export function findSlashQuery(text: string, caret: number): { query: string; start: number } | null {
  const before = text.slice(0, caret);
  const match = before.match(/(?:^|\s)\/([a-z0-9-]{0,24})$/i);
  if (!match) return null;
  return { query: match[1].toLowerCase(), start: caret - match[1].length - 1 };
}

export function filterSnippets(snippets: readonly SlashSnippet[], query: string, limit = 6): SlashSnippet[] {
  if (!query) return snippets.slice(0, limit);
  const starts = snippets.filter((s) => s.trigger.startsWith(query));
  const contains = snippets.filter((s) => !s.trigger.startsWith(query) && (s.trigger.includes(query) || s.label.toLowerCase().includes(query)));
  return [...starts, ...contains].slice(0, limit);
}

/** First name from an address list like `"Ann Lee" <ann@x.io>, bob@y.io`. */
export function firstRecipientName(to: string): string {
  const first = to.split(',')[0]?.trim() ?? '';
  const named = first.match(/^"?([^"<]+?)"?\s*</);
  const raw = named ? named[1] : first.split('@')[0];
  const word = raw.split(/[\s._-]+/)[0] || 'there';
  return word.charAt(0).toUpperCase() + word.slice(1);
}
