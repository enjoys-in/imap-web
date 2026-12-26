import type { AccountCompositionSettings } from '@/types/perAccountSettings';

/**
 * Turns the compose textarea's text into what is sent. The toolbar writes a
 * small markup (**bold**, *italic*, ~~strike~~, <u>, <sub>, <sup>, "> " quotes,
 * "- " / "1. " lists, [text](url) links); with HTML sending on it becomes HTML.
 */

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

/** Plain text as HTML: escaped, line breaks kept. */
export function plainTextToHtml(text: string): string {
  return `<p>${escapeHtml(text).replace(/\r?\n/g, '<br>')}</p>`;
}

const SAFE_URL = /^(https?:|mailto:)/i;

function inlineMarkup(escaped: string): string {
  return escaped
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (whole, label: string, url: string) => {
      const href = url.replace(/&#38;/g, '&');
      return SAFE_URL.test(href) ? `<a href="${escapeHtml(href)}">${label}</a>` : whole;
    })
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/~~([^~\n]+)~~/g, '<s>$1</s>')
    .replace(/&#60;(u|sub|sup)&#62;([\s\S]*?)&#60;\/\1&#62;/g, '<$1>$2</$1>');
}

type Block = { kind: 'p' | 'quote' | 'ul' | 'ol'; lines: string[] };

function blockKind(line: string): Block['kind'] {
  if (/^&#62;\s?/.test(line)) return 'quote';
  if (/^[-*]\s+/.test(line)) return 'ul';
  if (/^\d+\.\s+/.test(line)) return 'ol';
  return 'p';
}

const stripMarker = (line: string, kind: Block['kind']): string =>
  kind === 'quote'
    ? line.replace(/^&#62;\s?/, '')
    : kind === 'ul'
      ? line.replace(/^[-*]\s+/, '')
      : kind === 'ol'
        ? line.replace(/^\d+\.\s+/, '')
        : line;

function renderBlock({ kind, lines }: Block): string {
  const items = lines.map((line) => inlineMarkup(stripMarker(line, kind)));
  if (kind === 'ul' || kind === 'ol') return `<${kind}>${items.map((i) => `<li>${i}</li>`).join('')}</${kind}>`;
  if (kind === 'quote') {
    return `<blockquote style="margin:0 0 0 .8ex;border-left:2px solid #ccc;padding-left:1ex">${items.join('<br>')}</blockquote>`;
  }
  return `<p>${items.join('<br>')}</p>`;
}

/** The toolbar markup as HTML. Unknown tags stay escaped. */
export function formattedTextToHtml(text: string): string {
  const blocks: Block[] = [];
  for (const line of escapeHtml(text).split(/\r?\n/)) {
    if (!line.trim()) {
      blocks.push({ kind: 'p', lines: [] });
      continue;
    }
    const kind = blockKind(line);
    const last = blocks[blocks.length - 1];
    if (last && last.kind === kind && last.lines.length) last.lines.push(line);
    else blocks.push({ kind, lines: [line] });
  }
  return blocks
    .filter((block) => block.lines.length)
    .map(renderBlock)
    .join('');
}

export interface OutgoingBodies {
  bodyText?: string;
  bodyHtml?: string;
}

/** What to send for `body`, following the account's HTML / sending-format choice. */
export function buildOutgoingBodies(
  body: string,
  prefs: Pick<AccountCompositionSettings, 'composeInHtml' | 'sendingFormat'>
): OutgoingBodies {
  if (!prefs.composeInHtml) return { bodyText: body };
  const bodyHtml = formattedTextToHtml(body);
  return prefs.sendingFormat === 'html' ? { bodyHtml } : { bodyText: body, bodyHtml };
}

/** HTML for showing a just-sent message locally. */
export function previewHtml(bodies: OutgoingBodies): string {
  return bodies.bodyHtml ?? plainTextToHtml(bodies.bodyText ?? '');
}
