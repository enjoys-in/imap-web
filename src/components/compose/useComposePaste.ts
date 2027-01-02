'use client';

import { useCallback, useRef, useState } from 'react';
import type React from 'react';
import { useAttachFiles } from '@/hooks/useAttachFiles';
import { useToastStore } from '@/stores/useToastStore';
import { cleanPastedHtml } from '@/lib/compose/pasteHtml';
import { insertHtmlAt, insertTextAt } from '@/lib/compose/editorCommands';
import { autoLink } from '@/lib/compose/autoLink';
import type { RichEditor } from './useRichEditor';

interface Options {
  editor: Pick<RichEditor, 'getEditor' | 'restore' | 'sync'>;
  /** Plain-text accounts always paste text. */
  forcePlain: boolean;
}

/**
 * Pasting into the compose editor: rich pastes keep their formatting
 * (sanitized), "Paste as plain text" drops it, pasted images become
 * attachments. Also backs the toolbar's Paste menu, which reads the
 * clipboard directly.
 */
export function useComposePaste({ editor, forcePlain }: Options) {
  const [alwaysPlain, setAlwaysPlain] = useState(false);
  /** Set by Ctrl+Shift+V so that one paste is plain text. */
  const plainOnce = useRef(false);
  const attachFiles = useAttachFiles();
  const { getEditor, restore, sync } = editor;

  const insertClip = useCallback(
    (html: string, text: string, plain: boolean) => {
      const el = getEditor();
      if (!el) return;
      const cleaned = !plain && html ? cleanPastedHtml(html) : '';
      if (cleaned) insertHtmlAt(el, cleaned);
      else if (text) insertTextAt(el, text);
      // Pasted web addresses become links (not for accounts that write plain text).
      if (!forcePlain) autoLink(el, { skipAtCaret: false });
      sync();
    },
    [forcePlain, getEditor, sync]
  );

  const onPaste = useCallback(
    (e: React.ClipboardEvent<HTMLDivElement>) => {
      const data = e.clipboardData;
      const html = data.getData('text/html');
      const text = data.getData('text/plain');
      const files = Array.from(data.files ?? []);
      e.preventDefault();
      const plain = forcePlain || alwaysPlain || plainOnce.current;
      plainOnce.current = false;
      if (!html && !text && files.length) {
        const added = attachFiles(files);
        if (added.length) {
          useToastStore.getState().addToast({
            title: added.length === 1 ? 'Pasted file attached' : `${added.length} pasted files attached`,
            description: added.map((f) => f.name).join(', '),
            type: 'info',
          });
        }
        return;
      }
      insertClip(html, text, plain);
    },
    [alwaysPlain, attachFiles, forcePlain, insertClip]
  );

  /** Ctrl/Cmd+Shift+V: the next paste is plain text. */
  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'v') plainOnce.current = true;
  }, []);

  /** Toolbar Paste: reads the clipboard (the browser may ask for permission). */
  const pasteFromClipboard = useCallback(
    async (asPlain: boolean) => {
      const plain = asPlain || forcePlain || alwaysPlain;
      let html = '';
      let text = '';
      try {
        if (!plain && typeof navigator.clipboard.read === 'function') {
          for (const item of await navigator.clipboard.read()) {
            if (!html && item.types.includes('text/html')) html = await (await item.getType('text/html')).text();
            if (!text && item.types.includes('text/plain')) text = await (await item.getType('text/plain')).text();
          }
        } else {
          text = await navigator.clipboard.readText();
        }
      } catch {
        useToastStore.getState().addToast({
          title: 'Clipboard not available',
          description: 'The browser blocked clipboard access. Press Ctrl+V to paste, or Ctrl+Shift+V for plain text.',
          type: 'warning',
        });
        return;
      }
      if (!restore()) return;
      insertClip(html, text, plain);
    },
    [alwaysPlain, forcePlain, insertClip, restore]
  );

  return {
    onPaste,
    onKeyDown,
    pasteFromClipboard,
    alwaysPlain: alwaysPlain || forcePlain,
    toggleAlwaysPlain: () => setAlwaysPlain((v) => !v),
  };
}

export type ComposePaste = ReturnType<typeof useComposePaste>;
