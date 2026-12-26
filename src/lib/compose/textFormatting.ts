/**
 * Edits for the compose textarea's formatting toolbar. Each wraps or prefixes
 * the selection with the markup that src/lib/compose/composeBody.ts renders.
 */

export type TextFormatCommand =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strikethrough'
  | 'quote'
  | 'insertUnorderedList'
  | 'insertOrderedList'
  | 'subscript'
  | 'superscript';

export interface TextEdit {
  text: string;
  /** Caret position after the edit. */
  caret: number;
}

const WRAPPERS: Record<string, [string, string, string]> = {
  bold: ['**', '**', 'bold text'],
  italic: ['*', '*', 'italic text'],
  underline: ['<u>', '</u>', 'underlined text'],
  strikethrough: ['~~', '~~', 'strikethrough text'],
  subscript: ['<sub>', '</sub>', '2'],
  superscript: ['<sup>', '</sup>', '2'],
};

function prefixLines(selected: string, placeholder: string, prefix: (index: number) => string): string {
  const lines = (selected || placeholder).split('\n');
  return `\n${lines.map((line, i) => `${prefix(i)}${line}`).join('\n')}\n`;
}

function replacement(command: string, selected: string): string | null {
  const wrapper = WRAPPERS[command];
  if (wrapper) return `${wrapper[0]}${selected || wrapper[2]}${wrapper[1]}`;
  switch (command) {
    case 'quote':
      return prefixLines(selected, 'quoted text', () => '> ');
    case 'insertUnorderedList':
      return prefixLines(selected, 'list item', () => '- ');
    case 'insertOrderedList':
      return prefixLines(selected, 'list item', (i) => `${i + 1}. `);
    default:
      return null;
  }
}

function splice(text: string, start: number, end: number, insert: string): TextEdit {
  return { text: text.slice(0, start) + insert + text.slice(end), caret: start + insert.length };
}

/** Applies a toolbar command to the selection; null when the command is not a text format. */
export function applyTextFormat(text: string, start: number, end: number, command: string): TextEdit | null {
  const insert = replacement(command, text.slice(start, end));
  return insert === null ? null : splice(text, start, end, insert);
}

export function insertText(text: string, start: number, end: number, insert: string): TextEdit {
  return splice(text, start, end, insert);
}

/** A markdown link for the selection, or the URL as its own label. */
export function insertLink(text: string, start: number, end: number, url: string): TextEdit {
  const label = text.slice(start, end).trim() || url;
  return splice(text, start, end, `[${label}](${url})`);
}

const LINK_PATTERN = /^(https?:\/\/[^\s/$.?#][^\s]*|mailto:[^\s@]+@[^\s@]+\.[^\s@]+)$/i;

/** Accepts http(s) and mailto links; bare domains and emails are completed. */
export function normalizeLinkUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  let candidate = value;
  if (/^[^\s@:/]+@[^\s@]+\.[^\s@]+$/.test(value)) candidate = `mailto:${value}`;
  else if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) candidate = `https://${value}`;
  if (!LINK_PATTERN.test(candidate)) return null;
  if (/^https?:/i.test(candidate)) {
    try {
      const url = new URL(candidate);
      if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null;
    } catch {
      return null;
    }
  }
  return candidate;
}
