/**
 * DOM-free conversions between the compose editor's HTML and plain text.
 * Used for the text/plain part of outgoing mail, previews, the
 * missing-attachment check and for loading plain-text bodies into the editor.
 */

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

const HTML_TAG = /<\/?(?:div|p|br|span|b|i|u|s|em|strong|a|ul|ol|li|blockquote|font|table|tr|td|h[1-6]|img|hr|pre|sub|sup)\b[^>]*>/i;

/** True when `value` is HTML rather than plain text. */
export const looksLikeHtml = (value: string): boolean => HTML_TAG.test(value);

/** Text with line breaks as inline HTML (for inserting at the caret). */
export const textToInlineHtml = (text: string): string => escapeHtml(text).replace(/\r?\n/g, '<br>');

/** Plain text as editor HTML: one <div> per line, blank lines kept. */
export function textToHtml(text: string): string {
  if (!text) return '';
  return text
    .split(/\r?\n/)
    .map((line) => `<div>${line ? escapeHtml(line) : '<br>'}</div>`)
    .join('');
}

/** A stored body (HTML, or plain text from older callers) as editor HTML. */
export const toEditorHtml = (body: string): string => (looksLikeHtml(body) ? body : textToHtml(body));

const ENTITIES: Record<string, string> = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", copy: '©', reg: '®', trade: '™',
  hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“',
  bull: '•', middot: '·', euro: '€', pound: '£', laquo: '«', raquo: '»', shy: '',
};

export function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

const BLOCKS = new Set([
  'p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'pre', 'table',
  'tr', 'section', 'article', 'header', 'footer', 'center', 'address', 'dl', 'dt', 'dd',
]);
const VOID = new Set(['br', 'hr', 'img', 'meta', 'link', 'input', 'col', 'area', 'base', 'wbr']);
const SKIPPED = new Set(['style', 'script', 'head', 'title', 'template', 'noscript', 'xml']);
/** Classes (and attributes) that mark quoted originals rather than what the sender wrote. */
const QUOTED_MARK = /class\s*=\s*["'][^"']*\b(airsend-quoted|gmail_quote|moz-cite-prefix)\b|type\s*=\s*["']?cite/i;

const attr = (attrs: string, name: string): string | undefined =>
  new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(attrs)?.slice(1).find((v) => v !== undefined);

interface Frame {
  tag: string;
  skip?: boolean;
  exclude?: boolean;
  quote?: boolean;
  indent?: boolean;
  list?: { ordered: boolean; n: number };
  href?: string;
  linkText?: string;
}

export interface HtmlToTextOptions {
  /** Leave out quoted originals (reply/forward quotes, cite blockquotes). */
  excludeQuoted?: boolean;
}

/** Readable plain text for an HTML body: lists, quotes ("> "), links and blank lines kept. */
export function htmlToText(html: string, options: HtmlToTextOptions = {}): string {
  const lines: string[] = [];
  let line = '';
  let started = false;
  const stack: Frame[] = [];
  const has = (key: 'skip' | 'exclude') => stack.some((f) => f[key]);
  const prefix = () => {
    const quotes = stack.filter((f) => f.quote).length;
    const indents = stack.filter((f) => f.indent || f.list).length;
    return '> '.repeat(quotes) + '  '.repeat(Math.max(0, indents - (stack.some((f) => f.tag === 'li') ? 1 : 0)));
  };
  const breakLine = (force = false) => {
    if (started || force) lines.push(line.replace(/\s+$/, ''));
    line = '';
    started = false;
  };
  const emit = (text: string) => {
    if (has('skip') || (options.excludeQuoted && has('exclude'))) return;
    if (!started) {
      text = text.replace(/^\s+/, '');
      if (!text) return;
      line = prefix();
      started = true;
    }
    line += text;
    for (const f of stack) if (f.href !== undefined) f.linkText = (f.linkText ?? '') + text;
  };

  const tokens = html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-zA-Z][\w:-]*)([^>]*)>|([^<]+|<)/g);
  for (const [, closing, rawTag, attrs = '', text] of tokens) {
    if (text !== undefined) {
      const inPre = stack.some((f) => f.tag === 'pre');
      const decoded = decodeEntities(inPre ? text : text.replace(/\s+/g, ' '));
      if (inPre && decoded.includes('\n')) {
        decoded.split('\n').forEach((part, i) => {
          if (i > 0) breakLine(true);
          emit(part);
        });
      } else emit(decoded);
      continue;
    }
    const tag = rawTag.toLowerCase();
    if (!closing) {
      if (tag === 'br') {
        if (!has('skip') && !(options.excludeQuoted && has('exclude'))) breakLine(true);
        continue;
      }
      if (tag === 'hr') {
        breakLine();
        emit('----------');
        breakLine();
        continue;
      }
      if (tag === 'img') {
        const alt = attr(attrs, 'alt');
        if (alt) emit(`[${decodeEntities(alt)}]`);
        continue;
      }
      if (VOID.has(tag)) continue;
      const frame: Frame = { tag };
      if (SKIPPED.has(tag)) frame.skip = true;
      if (QUOTED_MARK.test(attrs)) frame.exclude = true;
      if (tag === 'blockquote') {
        const style = attr(attrs, 'style') ?? '';
        if (/border-left/i.test(style) || /cite/i.test(attr(attrs, 'type') ?? '') || !style) frame.quote = true;
        else frame.indent = true;
      }
      if (tag === 'ul' || tag === 'ol') frame.list = { ordered: tag === 'ol', n: 0 };
      if (tag === 'a') frame.href = attr(attrs, 'href');
      if (BLOCKS.has(tag)) breakLine();
      if (tag === 'td' || tag === 'th') emit(' ');
      stack.push(frame);
      if (tag === 'li') {
        const list = [...stack].reverse().find((f) => f.list)?.list;
        if (list) list.n += 1;
        emit(list?.ordered ? `${list.n}. ` : '- ');
      }
      continue;
    }
    const at = stack.map((f) => f.tag).lastIndexOf(tag);
    if (at < 0) continue;
    for (const frame of stack.splice(at).reverse()) {
      if (frame.tag === 'a' && frame.href && !/^(cid|data):/i.test(frame.href)) {
        const href = decodeEntities(frame.href);
        const label = (frame.linkText ?? '').trim();
        const bare = href.replace(/^mailto:/i, '');
        if (label && label !== href && label !== bare) emit(` <${bare}>`);
        else if (!label) emit(bare);
      }
      if (BLOCKS.has(frame.tag)) breakLine();
      if (frame.tag === 'p' && lines.length && lines[lines.length - 1] !== '') lines.push('');
    }
  }
  breakLine();
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** Plain text for a stored body, HTML or not. */
export function bodyToText(body: string, options: HtmlToTextOptions = {}): string {
  return looksLikeHtml(body) ? htmlToText(body, options) : body.trim();
}
