import { useComposeStore } from '@/stores/useComposeStore';
import { textToInlineHtml, toEditorHtml } from './htmlText';

/**
 * Lets compose menus outside the editor (signatures, templates, dictation)
 * insert at the writer's caret as an undoable edit. With no editor mounted
 * (minimized window) the content goes into the stored body instead, above
 * the quoted original.
 */

export interface ComposeEditorHandle {
  /** Inserts HTML at the caret, or the last caret position in the editor. */
  insertHtml: (html: string) => void;
  insertText: (text: string) => void;
  replaceQuote: (html: string) => void;
}

let active: ComposeEditorHandle | null = null;

/** Called by the mounted editor; returns the unregister function. */
export function registerComposeEditor(handle: ComposeEditorHandle): () => void {
  active = handle;
  return () => {
    if (active === handle) active = null;
  };
}

const QUOTE_START = /<div class="airsend-quoted"/i;

/** `html` added to a stored body just above its quoted original (or at the end). */
export function insertBeforeQuote(body: string, html: string): string {
  const current = toEditorHtml(body);
  const at = current.search(QUOTE_START);
  return at < 0 ? current + html : current.slice(0, at) + html + current.slice(at);
}

export function replaceQuoteIn(root: ParentNode, html: string): boolean {
  const quote = root.querySelector('.airsend-quoted');
  if (!quote) return false;
  quote.outerHTML = html;
  return true;
}

export function replaceQuoteInCompose(html: string): void {
  if (active) {
    active.replaceQuote(html);
    return;
  }
  const { body, updateFields } = useComposeStore.getState();
  const template = document.createElement('template');
  template.innerHTML = toEditorHtml(body);
  if (replaceQuoteIn(template.content, html)) updateFields({ body: template.innerHTML });
}

export function insertHtmlIntoCompose(html: string): void {
  if (active) {
    active.insertHtml(html);
    return;
  }
  const { body, updateFields } = useComposeStore.getState();
  updateFields({ body: insertBeforeQuote(body, html) });
}

export function insertTextIntoCompose(text: string): void {
  if (active) active.insertText(text);
  else insertHtmlIntoCompose(`<div>${textToInlineHtml(text)}</div>`);
}
