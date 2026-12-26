'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import type React from 'react';
import { useComposeStore, useMailStore } from '@/stores';
import { useEmailTemplatesStore } from '@/stores/useEmailTemplatesStore';
import { useSession } from '@/components/providers/SessionProvider';
import { useToastStore } from '@/stores/useToastStore';
import { getAutoSignature } from '@/lib/compose/composePreferences';
import { insertHtmlAt, selectRange, selectionRangeIn } from '@/lib/compose/editorCommands';
import { textToInlineHtml } from '@/lib/compose/htmlText';
import { findFreeSlots, formatSlotsForEmail } from '@/lib/compose/meetingSlots';
import { buildSnippets, filterSnippets, findSlashQuery, firstRecipientName, type SlashSnippet } from '@/lib/compose/slashSnippets';

interface Options {
  getEditor: () => HTMLDivElement | null;
}

/** Where the "/word" being typed sits: its text node and the offset of the "/". */
interface SlashAnchor {
  node: Text;
  start: number;
  query: string;
}

/** The "/word" as a range: up to the caret if it is still in that text, else as typed. */
function slashRange(editor: HTMLElement, { node, start, query }: SlashAnchor): Range | null {
  if (!node.isConnected || start >= node.length) return null;
  const caret = selectionRangeIn(editor);
  const typedEnd = Math.min(node.length, start + 1 + query.length);
  const atCaret = caret?.collapsed && caret.startContainer === node && caret.startOffset > start;
  const range = document.createRange();
  range.setStart(node, start);
  range.setEnd(node, caret && atCaret ? caret.startOffset : typedEnd);
  return range;
}

/** "/thanks", "/intro", "/sig", "/meet" and template snippets in the rich compose editor. */
export function useSlashSnippets({ getEditor }: Options) {
  const templates = useEmailTemplatesStore((s) => s.templates);
  const { account } = useSession();
  const snippets = useMemo(() => buildSnippets(templates), [templates]);
  const [query, setQuery] = useState<string | null>(null);
  const anchorRef = useRef<SlashAnchor | null>(null);
  const [highlight, setHighlight] = useState(0);
  const [busy, setBusy] = useState(false);

  const matches = useMemo(() => (query !== null ? filterSnippets(snippets, query) : []), [query, snippets]);
  const isOpen = query !== null && matches.length > 0;

  const close = useCallback(() => {
    anchorRef.current = null;
    setQuery(null);
  }, []);

  /** Call after every edit: looks for a "/word" ending at the caret. */
  const onInput = useCallback(() => {
    const editor = getEditor();
    const range = editor ? selectionRangeIn(editor) : null;
    const node = range?.startContainer;
    if (!range || !range.collapsed || !(node instanceof Text)) {
      close();
      return;
    }
    const found = findSlashQuery(node.data, range.startOffset);
    anchorRef.current = found ? { node, start: found.start, query: found.query } : null;
    setQuery(found ? found.query : null);
    setHighlight(0);
  }, [close, getEditor]);

  const insert = useCallback(
    async (snippet: SlashSnippet) => {
      const editor = getEditor();
      const anchor = anchorRef.current;
      if (!editor || !anchor) return;
      close();
      const { to, mode } = useComposeStore.getState();
      const use = mode === 'new' || mode === 'editDraft' ? 'new' : 'reply';
      setBusy(true);
      try {
        const resolved = await snippet.resolve({
          recipientName: firstRecipientName(to),
          senderName: account?.displayName || account?.email || '',
          signature: getAutoSignature(useMailStore.getState().selectedAccountId, use) || '',
          meetingTimes: async () => {
            const { slots, checkedCalendar } = await findFreeSlots({ email: account?.email });
            if (!checkedCalendar) {
              useToastStore.getState().addToast({
                title: 'Calendar not checked',
                description: 'CalDev availability was unavailable, so these are working-hour suggestions only.',
                type: 'warning',
              });
            }
            return slots.length ? formatSlotsForEmail(slots) : 'I am flexible this week — what times work for you?';
          },
        });
        const range = slashRange(editor, anchor);
        const html = snippet.html ? resolved.trim() : textToInlineHtml(resolved);
        if (html) {
          insertHtmlAt(editor, html, range);
        } else if (range) {
          // Nothing to insert (e.g. no signature set): just remove the "/word".
          editor.focus();
          selectRange(range);
          document.execCommand('delete');
        }
      } finally {
        setBusy(false);
      }
    },
    [account, close, getEditor]
  );

  /** Arrow keys / Enter / Tab / Escape while the menu is open. Returns true when handled. */
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent): boolean => {
      if (!isOpen) return false;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        setHighlight((h) => (h + step + matches.length) % matches.length);
        return true;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        void insert(matches[highlight] ?? matches[0]);
        return true;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return true;
      }
      return false;
    },
    [close, highlight, insert, isOpen, matches]
  );

  return { isOpen, matches, highlight, setHighlight, busy, insert, onInput, onKeyDown, close };
}
