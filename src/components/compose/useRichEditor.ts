'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';
import { useComposeStore } from '@/stores/useComposeStore';
import { isBodyEmpty, sanitizeComposeHtml } from '@/lib/compose/composeBody';
import { registerComposeEditor, replaceQuoteIn } from '@/lib/compose/editorBridge';
import {
  applyLineSpacing,
  defaultCaret,
  insertHtmlAt,
  insertTextAt,
  normalizeFontSizes,
  readFormatState,
  runEditorCommand,
  selectRange,
  selectionRangeIn,
  type EditorCommand,
  type FormatState,
} from '@/lib/compose/editorCommands';
import { escapeHtml, toEditorHtml } from '@/lib/compose/htmlText';

/** Inserted content with no caret in the editor goes above the signature and quoted original. */
const INSERT_BEFORE = ['.airsend-signature', '.airsend-quoted'];

const SHORTCUTS: Record<string, EditorCommand> = { b: 'bold', i: 'italic', u: 'underline', z: 'undo', y: 'redo' };

/**
 * The compose body as a contenteditable editor: keeps it in step with the
 * compose store, remembers the caret while toolbar menus have focus, runs
 * formatting commands and handles the formatting shortcuts.
 */
export function useRichEditor() {
  const body = useComposeStore((s) => s.body);
  const updateFields = useComposeStore((s) => s.updateFields);
  const editorRef = useRef<HTMLDivElement>(null);
  /** The body string the editor last produced or loaded, to tell our own edits from outside changes. */
  const lastSynced = useRef<string | null>(null);
  const lastRange = useRef<Range | null>(null);
  const [format, setFormat] = useState<FormatState | null>(null);
  /** Set while the Insert link dialog is open: where the link goes. */
  const [linkTarget, setLinkTarget] = useState<{ range: Range | null } | null>(null);
  const isEmpty = useMemo(() => isBodyEmpty(body), [body]);

  // Bodies set from outside (reply seed, draft, restored window, undo send) are loaded into the editor.
  useLayoutEffect(() => {
    const el = editorRef.current;
    if (!el || body === lastSynced.current) return;
    el.innerHTML = sanitizeComposeHtml(toEditorHtml(body));
    lastSynced.current = body;
    lastRange.current = null;
  }, [body]);

  /** Copies the editor's HTML into the compose store. */
  const sync = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    normalizeFontSizes(el);
    const html = el.innerHTML;
    if (html === lastSynced.current) return;
    lastSynced.current = html;
    updateFields({ body: html });
  }, [updateFields]);

  /** Callback ref for the contenteditable element. */
  const attachEditor = useCallback((el: HTMLDivElement | null) => {
    editorRef.current = el;
  }, []);
  const getEditor = useCallback(() => editorRef.current, []);

  const refreshFormat = useCallback(() => {
    const el = editorRef.current;
    const next = el ? readFormatState(el) : null;
    if (next) setFormat((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, []);

  useEffect(() => {
    const onSelectionChange = () => {
      const el = editorRef.current;
      const range = el ? selectionRangeIn(el) : null;
      if (!range) return;
      lastRange.current = range.cloneRange();
      refreshFormat();
    };
    document.addEventListener('selectionchange', onSelectionChange);
    return () => document.removeEventListener('selectionchange', onSelectionChange);
  }, [refreshFormat]);

  /** The caret to act on: the live selection, the last one in the editor, or above the quote. */
  const targetRange = useCallback((el: HTMLElement): Range => {
    const live = selectionRangeIn(el);
    if (live) return live;
    const last = lastRange.current;
    return last && el.contains(last.commonAncestorContainer) ? last : defaultCaret(el, INSERT_BEFORE);
  }, []);

  /** Focuses the editor with the caret back where the writer left it. */
  const restore = useCallback((): HTMLDivElement | null => {
    const el = editorRef.current;
    if (!el) return null;
    const range = targetRange(el);
    el.focus();
    selectRange(range);
    return el;
  }, [targetRange]);

  const run = useCallback(
    (command: EditorCommand, value?: string) => {
      const el = restore();
      if (!el) return;
      runEditorCommand(el, command, value);
      sync();
      refreshFormat();
    },
    [refreshFormat, restore, sync]
  );

  const setLineSpacing = useCallback(
    (lineHeight: string) => {
      const el = restore();
      if (!el) return;
      applyLineSpacing(el, lineHeight);
      sync();
    },
    [restore, sync]
  );

  const insertHtml = useCallback(
    (html: string) => {
      const el = editorRef.current;
      if (!el) return;
      insertHtmlAt(el, html, targetRange(el));
      sync();
    },
    [sync, targetRange]
  );

  const insertText = useCallback(
    (text: string) => {
      const el = editorRef.current;
      if (!el) return;
      insertTextAt(el, text, targetRange(el));
      sync();
    },
    [sync, targetRange]
  );

  const replaceQuote = useCallback(
    (html: string) => {
      const el = editorRef.current;
      if (el && replaceQuoteIn(el, sanitizeComposeHtml(html))) sync();
    },
    [sync]
  );

  // Signature, template and dictation menus insert through the bridge.
  useEffect(() => registerComposeEditor({ insertHtml, insertText, replaceQuote }), [insertHtml, insertText, replaceQuote]);

  const openLinkDialog = useCallback(() => {
    const el = editorRef.current;
    setLinkTarget({ range: el ? targetRange(el).cloneRange() : null });
  }, [targetRange]);

  const insertLink = useCallback(
    (url: string) => {
      const el = editorRef.current;
      const range = linkTarget?.range ?? null;
      setLinkTarget(null);
      if (!el) return;
      el.focus();
      if (range) selectRange(range);
      if (!range || range.collapsed) insertHtmlAt(el, `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>&nbsp;`);
      else runEditorCommand(el, 'createLink', url);
      sync();
    },
    [linkTarget, sync]
  );

  const closeLinkDialog = useCallback(() => setLinkTarget(null), []);

  /** Ctrl/Cmd + B, I, U, Z, Y (Shift+Z redoes) and K. Ctrl+Enter is left to the send shortcut. */
  const onShortcut = useCallback(
    (e: React.KeyboardEvent): boolean => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return false;
      const key = e.key.toLowerCase();
      if (key === 'k') {
        e.preventDefault();
        openLinkDialog();
        return true;
      }
      const command = key === 'z' && e.shiftKey ? 'redo' : SHORTCUTS[key];
      if (!command || (e.shiftKey && key !== 'z')) return false;
      e.preventDefault();
      run(command);
      return true;
    },
    [openLinkDialog, run]
  );

  return {
    attachEditor,
    getEditor,
    format,
    isEmpty,
    sync,
    restore,
    run,
    setLineSpacing,
    insertHtml,
    insertText,
    onShortcut,
    linkOpen: linkTarget !== null,
    openLinkDialog,
    insertLink,
    closeLinkDialog,
  };
}

export type RichEditor = ReturnType<typeof useRichEditor>;
