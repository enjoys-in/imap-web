import { QUOTE_STYLE } from './composeBody';

/**
 * Command layer for the compose editor (a contenteditable element). Inline
 * and list formatting go through document.execCommand so the browser's own
 * undo/redo stack (Ctrl+Z / Ctrl+Y) covers them; font size, quotes and line
 * spacing get a small DOM fix-up afterwards.
 */

export type ToggleCommand =
  | 'bold' | 'italic' | 'underline' | 'strikeThrough' | 'subscript' | 'superscript'
  | 'insertUnorderedList' | 'insertOrderedList';

export type EditorCommand =
  | ToggleCommand
  | 'removeFormat' | 'indent' | 'outdent' | 'undo' | 'redo' | 'unlink' | 'insertHorizontalRule'
  | 'justifyLeft' | 'justifyCenter' | 'justifyRight' | 'justifyFull'
  | 'quote' | 'fontName' | 'fontSize' | 'foreColor' | 'hiliteColor' | 'createLink';

export const TOGGLES: ToggleCommand[] = [
  'bold', 'italic', 'underline', 'strikeThrough', 'subscript', 'superscript', 'insertUnorderedList', 'insertOrderedList',
];

const CSS_COMMANDS = new Set(['fontName', 'foreColor', 'hiliteColor', 'backColor']);
const BLOCK_TAGS = new Set(['DIV', 'P', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'PRE', 'TD']);
/** execCommand only knows sizes 1–7; 7 is used as a marker and replaced with the chosen point size. */
const SIZE_MARKER = '7';
let pendingFontSizePt = 11;

function exec(command: string, value?: string): boolean {
  document.execCommand('styleWithCSS', false, CSS_COMMANDS.has(command) ? 'true' : 'false');
  return document.execCommand(command, false, value);
}

/** The selection as a Range when it lies inside `editor`. */
export function selectionRangeIn(editor: HTMLElement): Range | null {
  const sel = typeof window !== 'undefined' ? window.getSelection() : null;
  if (!sel || !sel.rangeCount) return null;
  const range = sel.getRangeAt(0);
  return editor.contains(range.commonAncestorContainer) ? range : null;
}

export function selectRange(range: Range): void {
  const sel = window.getSelection();
  sel?.removeAllRanges();
  sel?.addRange(range);
}

/** A caret before the first element matching `selectors` (e.g. the quoted original), else at the end. */
export function defaultCaret(editor: HTMLElement, selectors: string[]): Range {
  const range = document.createRange();
  const anchor = selectors.map((s) => editor.querySelector(s)).find(Boolean);
  if (anchor) range.setStartBefore(anchor);
  else range.selectNodeContents(editor);
  range.collapse(anchor ? true : false);
  return range;
}

/** Turns size markers left by execCommand('fontSize') (also from typing after it) into point sizes. */
export function normalizeFontSizes(editor: HTMLElement): void {
  for (const el of Array.from(editor.querySelectorAll<HTMLElement>(`font[size="${SIZE_MARKER}"]`))) {
    el.removeAttribute('size');
    el.style.fontSize = `${pendingFontSizePt}pt`;
  }
}

/** Gives quotes made with the Quote button the same look they are sent with. */
function decorateQuotes(editor: HTMLElement): void {
  for (const el of Array.from(editor.querySelectorAll('blockquote:not([style])'))) el.setAttribute('style', QUOTE_STYLE);
}

function closestBlock(node: Node | null, editor: HTMLElement): HTMLElement | null {
  for (let n = node; n && n !== editor; n = n.parentNode) {
    if (n instanceof HTMLElement && BLOCK_TAGS.has(n.tagName)) return n;
  }
  return null;
}

const inQuote = (editor: HTMLElement, range: Range): boolean => {
  for (let n: Node | null = range.startContainer; n && n !== editor; n = n.parentNode) {
    if (n instanceof HTMLElement && n.tagName === 'BLOCKQUOTE' && !n.style.marginLeft) return true;
  }
  return false;
};

/** Runs a toolbar or shortcut command on the current selection inside `editor`. */
export function runEditorCommand(editor: HTMLElement, command: EditorCommand, value?: string): void {
  switch (command) {
    case 'quote': {
      const range = selectionRangeIn(editor);
      exec('formatBlock', range && inQuote(editor, range) ? 'div' : 'blockquote');
      decorateQuotes(editor);
      return;
    }
    case 'fontSize':
      pendingFontSizePt = Number(value) || pendingFontSizePt;
      exec('fontSize', SIZE_MARKER);
      normalizeFontSizes(editor);
      return;
    case 'hiliteColor':
      if (!exec('hiliteColor', value)) exec('backColor', value);
      return;
    default:
      exec(command, value);
  }
}

/** Inserts HTML at `range` (or the current caret) as one undoable step. */
export function insertHtmlAt(editor: HTMLElement, html: string, range?: Range | null): void {
  editor.focus();
  if (range) selectRange(range);
  exec('insertHTML', html);
}

export function insertTextAt(editor: HTMLElement, text: string, range?: Range | null): void {
  editor.focus();
  if (range) selectRange(range);
  exec('insertText', text);
}

/** Line height for every block the selection touches (wrapping loose text in a block first). */
export function applyLineSpacing(editor: HTMLElement, lineHeight: string): void {
  const collect = (range: Range): HTMLElement[] => {
    const found = new Set<HTMLElement>();
    const start = closestBlock(range.startContainer, editor);
    if (start) found.add(start);
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!range.intersectsNode(node)) continue;
      const block = closestBlock(node, editor);
      if (block) found.add(block);
    }
    // Keep the innermost blocks only (a list item rather than its list).
    return [...found].filter((b) => ![...found].some((o) => o !== b && b.contains(o)));
  };
  let range = selectionRangeIn(editor);
  if (!range) return;
  let blocks = collect(range);
  if (!blocks.length) {
    exec('formatBlock', 'div');
    range = selectionRangeIn(editor);
    blocks = range ? collect(range) : [];
  }
  blocks.forEach((block) => (block.style.lineHeight = lineHeight));
}

export interface FormatState {
  toggles: Record<ToggleCommand, boolean>;
  align: 'left' | 'center' | 'right' | 'justify';
  fontName: string;
  fontSizePt: number | null;
}

const firstFamily = (family: string): string => family.split(',')[0]?.trim().replace(/^["']|["']$/g, '') ?? '';

function anchorElement(editor: HTMLElement, range: Range): HTMLElement {
  const node = range.startContainer;
  const el = node instanceof HTMLElement ? node : node.parentElement;
  return el && editor.contains(el) ? el : editor;
}

/** What the toolbar should show as active for the current selection. */
export function readFormatState(editor: HTMLElement): FormatState | null {
  const range = selectionRangeIn(editor);
  if (!range) return null;
  const state = (cmd: string) => {
    try {
      return document.queryCommandState(cmd);
    } catch {
      return false;
    }
  };
  const toggles = Object.fromEntries(TOGGLES.map((c) => [c, state(c)])) as Record<ToggleCommand, boolean>;
  const align = state('justifyCenter') ? 'center' : state('justifyRight') ? 'right' : state('justifyFull') ? 'justify' : 'left';
  const style = getComputedStyle(anchorElement(editor, range));
  const px = parseFloat(style.fontSize);
  return {
    toggles,
    align,
    fontName: firstFamily(style.fontFamily),
    fontSizePt: Number.isFinite(px) ? Math.round(px * 0.75 * 2) / 2 : null,
  };
}

/** Character formatting copied by the format painter. */
export interface CopiedMarks {
  toggles: Partial<Record<ToggleCommand, boolean>>;
  fontName: string;
  fontSizePt: number | null;
  color: string | null;
  background: string | null;
}

const TRANSPARENT = /^(transparent|rgba\(0, 0, 0, 0\))$/;

export function captureMarks(editor: HTMLElement): CopiedMarks | null {
  const range = selectionRangeIn(editor);
  const format = readFormatState(editor);
  if (!range || !format) return null;
  const el = anchorElement(editor, range);
  const color = getComputedStyle(el).color;
  let background: string | null = null;
  for (let n: HTMLElement | null = el; n && n !== editor; n = n.parentElement) {
    const bg = getComputedStyle(n).backgroundColor;
    if (!TRANSPARENT.test(bg)) {
      background = bg;
      break;
    }
  }
  // Lists are paragraph formatting, not character marks.
  const inline = Object.fromEntries(Object.entries(format.toggles).filter(([cmd]) => !cmd.startsWith('insert')));
  return {
    toggles: inline,
    fontName: format.fontName,
    fontSizePt: format.fontSizePt,
    color: color === getComputedStyle(editor).color ? null : color,
    background,
  };
}

/** Replaces the selection's character formatting with `marks`. */
export function applyMarks(editor: HTMLElement, marks: CopiedMarks): void {
  exec('removeFormat');
  for (const [cmd, on] of Object.entries(marks.toggles)) if (on) exec(cmd);
  if (marks.fontName) exec('fontName', marks.fontName);
  if (marks.fontSizePt) runEditorCommand(editor, 'fontSize', String(marks.fontSizePt));
  if (marks.color) exec('foreColor', marks.color);
  if (marks.background) runEditorCommand(editor, 'hiliteColor', marks.background);
}
