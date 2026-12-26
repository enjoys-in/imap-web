import { composeBodyText } from '@/lib/compose/composeBody';

/**
 * Utility to detect if an email draft mentions attachments while none are actually attached.
 */

const ATTACHMENT_KEYWORDS = [
  /\b(?:see|find|check|view)\s+(?:the\s+)?attached\b/i,
  /\b(?:i(?:'ve| have)?\s+attached)\b/i,
  /\b(?:attached\s+(?:is|are|please\s+find|herewith|file|document|pdf|image|screenshot|presentation|sheet|deck|invoice|receipt|contract))\b/i,
  /\b(?:please\s+find\s+attached)\b/i,
  /\b(?:enclosed\s+(?:is|are|please\s+find|herewith|file|document))\b/i,
  /\b(?:attachment(?:s)?\s+(?:is|are|included|here))\b/i,
  /\b(?:sending\s+(?:you\s+)?(?:the\s+)?attachment)\b/i,
  /\b(?:in\s+the\s+attachment(?:s)?)\b/i,
];

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Comma-separated user words as whole-word patterns. */
export function keywordPatterns(keywords = ''): RegExp[] {
  return keywords
    .split(',')
    .map((word) => word.trim())
    .filter(Boolean)
    .map((word) => new RegExp(`\\b${escapeRegExp(word)}\\b`, 'i'));
}

/**
 * Only what the sender wrote, as plain text: the compose HTML without its
 * quoted original, then (for older plain-text bodies) without anything below
 * a reply/forward separator or on "> " lines.
 */
function ownText(body: string): string {
  const text = composeBodyText(body, true);
  const cut = text.search(/^_{10,}\s*$/m);
  const written = cut >= 0 ? text.slice(0, cut) : text;
  return written
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('>'))
    .join('\n');
}

export function hasAttachmentReference(subject?: string, body?: string, extraKeywords = ''): boolean {
  const combined = `${subject || ''} ${ownText(body || '')}`;
  return [...ATTACHMENT_KEYWORDS, ...keywordPatterns(extraKeywords)].some((rx) => rx.test(combined));
}

export function shouldWarnMissingAttachment(
  subject: string,
  body: string,
  attachmentCount: number,
  extraKeywords = ''
): boolean {
  if (attachmentCount > 0) return false;
  return hasAttachmentReference(subject, body, extraKeywords);
}
