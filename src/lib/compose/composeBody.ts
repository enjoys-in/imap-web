import DOMPurify from 'dompurify';
import type { AccountCompositionSettings } from '@/types/perAccountSettings';
import { escapeHtml, htmlToText, textToHtml, toEditorHtml } from './htmlText';

/**
 * The compose body is HTML written by the rich editor. This module sanitizes
 * it and builds what is sent: an HTML part plus a plain-text part derived
 * from it (or text only for plain-text accounts).
 */

export { escapeHtml };

/** Font the editor shows and outgoing HTML declares, so recipients see the same. */
export const COMPOSE_FONT = { family: "'Segoe UI', Calibri, Arial, sans-serif", size: '11pt' } as const;
export const QUOTE_STYLE = 'margin:0 0 0 .8ex;border-left:2px solid #ccc;padding-left:1ex';

const COMPOSE_TAGS = [
  'a', 'b', 'big', 'blockquote', 'br', 'center', 'code', 'del', 'div', 'em', 'font', 'h1', 'h2', 'h3',
  'h4', 'h5', 'h6', 'hr', 'i', 'img', 'ins', 'li', 'ol', 'p', 'pre', 's', 'small', 'span', 'strike',
  'strong', 'sub', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'caption', 'u', 'ul',
];
const COMPOSE_ATTRS = [
  'align', 'alt', 'bgcolor', 'border', 'cellpadding', 'cellspacing', 'class', 'color', 'colspan', 'dir',
  'face', 'height', 'href', 'rowspan', 'size', 'src', 'style', 'title', 'type', 'valign', 'width',
];

/** Editor/outgoing HTML with scripts, handlers, forms and unsafe URLs removed. */
export function sanitizeComposeHtml(html: string): string {
  if (!html) return '';
  if (typeof window === 'undefined' || !DOMPurify.isSupported) {
    // No DOM (server render): keep only text so nothing unsafe passes through.
    return textToHtml(htmlToText(html));
  }
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: COMPOSE_TAGS,
    ALLOWED_ATTR: COMPOSE_ATTRS,
    ALLOW_DATA_ATTR: false,
    // Also applied to non-URL attribute values (face, size, …), so values without a scheme pass.
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel|cid):|data:image\/(?:png|jpe?g|gif|webp);|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
  });
}

/** Plain text of the body; `excludeQuoted` drops reply/forward quotes. */
export function composeBodyText(body: string, excludeQuoted = false): string {
  return htmlToText(toEditorHtml(body), { excludeQuoted });
}

/** True when the body has nothing typed (empty lines and bare markup do not count). */
export const isBodyEmpty = (body: string): boolean => !composeBodyText(body).trim() && !/<img\b/i.test(body);

/** Plain text as HTML: escaped, line breaks kept. */
export function plainTextToHtml(text: string): string {
  return `<p>${escapeHtml(text).replace(/\r?\n/g, '<br>')}</p>`;
}

const FONT_WRAPPER = /^<div style="font-family:[^"]*;\s*font-size:[^";]*;?">([\s\S]*)<\/div>$/;

/** The HTML that is sent or saved: sanitized, quotes styled, trailing blank lines dropped, font declared. */
export function finalizeOutgoingHtml(body: string): string {
  const clean = unwrapFontWrapper(sanitizeComposeHtml(toEditorHtml(body)))
    .replace(/<blockquote(?![^>]*\bstyle=)([^>]*)>/gi, `<blockquote$1 style="${QUOTE_STYLE}">`)
    .replace(/(?:<div>(?:\s|<br\s*\/?>)*<\/div>|<br\s*\/?>|\s)+$/i, '');
  return `<div style="font-family:${COMPOSE_FONT.family.replace(/'/g, '&#39;')};font-size:${COMPOSE_FONT.size}">${clean}</div>`;
}

export interface OutgoingBodies {
  bodyText?: string;
  bodyHtml?: string;
}

/**
 * What to send for `body`. HTML accounts get a multipart message (HTML plus a
 * derived text part; "HTML only" leaves the text part out); plain-text
 * accounts get the text only.
 */
export function buildOutgoingBodies(
  body: string,
  prefs: Pick<AccountCompositionSettings, 'composeInHtml' | 'sendingFormat'>
): OutgoingBodies {
  const bodyText = composeBodyText(body);
  if (!prefs.composeInHtml) return { bodyText };
  const bodyHtml = finalizeOutgoingHtml(body);
  return prefs.sendingFormat === 'html' ? { bodyHtml } : { bodyText, bodyHtml };
}

/** Text and HTML for saving a draft (always both, so it reopens with its formatting). */
export function buildDraftBodies(body: string): Required<OutgoingBodies> {
  return { bodyText: composeBodyText(body), bodyHtml: finalizeOutgoingHtml(body) };
}

/** HTML for showing a just-sent message locally. */
export function previewHtml(bodies: OutgoingBodies): string {
  return bodies.bodyHtml ?? plainTextToHtml(bodies.bodyText ?? '');
}

/** A saved draft (or any message) as editor HTML: its HTML part if it has one, else its text. */
export function messageBodyToEditorHtml(source: { bodyHtml?: string; bodyText?: string } | null | undefined): string {
  if (!source) return '';
  if (source.bodyHtml?.trim()) return unwrapFontWrapper(sanitizeComposeHtml(source.bodyHtml));
  return textToHtml(source.bodyText ?? '');
}

/** Drops the font wrapper `finalizeOutgoingHtml` adds, so reopening and resaving does not nest it. */
function unwrapFontWrapper(html: string): string {
  const inner = FONT_WRAPPER.exec(html.trim())?.[1];
  if (inner === undefined) return html;
  // Only when the wrapper's closing tag is the last one (its inner divs balance).
  let depth = 0;
  for (const [, close] of inner.matchAll(/<(\/?)div\b/gi)) {
    depth += close ? -1 : 1;
    if (depth < 0) return html;
  }
  return depth === 0 ? inner : html;
}
