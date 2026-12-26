'use client';

import { useCallback, useMemo, useState } from 'react';
import type React from 'react';
import { useComposeStore, useMailStore } from '@/stores';
import { useEmailTemplatesStore } from '@/stores/useEmailTemplatesStore';
import { useSession } from '@/components/providers/SessionProvider';
import { useToastStore } from '@/stores/useToastStore';
import { getAutoSignature } from '@/lib/compose/composePreferences';
import { findFreeSlots, formatSlotsForEmail } from '@/lib/compose/meetingSlots';
import { buildSnippets, filterSnippets, findSlashQuery, firstRecipientName, type SlashSnippet } from '@/lib/compose/slashSnippets';
import type { TextEdit } from '@/lib/compose/textFormatting';

interface Options {
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  commit: (edit: TextEdit) => void;
}

/** "/thanks", "/intro", "/sig", "/meet" and template snippets in the compose body. */
export function useSlashSnippets({ textareaRef, commit }: Options) {
  const templates = useEmailTemplatesStore((s) => s.templates);
  const { account } = useSession();
  const snippets = useMemo(() => buildSnippets(templates), [templates]);
  const [query, setQuery] = useState<{ text: string; start: number } | null>(null);
  const [highlight, setHighlight] = useState(0);
  const [busy, setBusy] = useState(false);

  const matches = useMemo(() => (query ? filterSnippets(snippets, query.text) : []), [query, snippets]);
  const isOpen = Boolean(query) && matches.length > 0;

  /** Call after every body change with the textarea's new value and caret. */
  const onTextChange = useCallback((text: string, caret: number) => {
    const found = findSlashQuery(text, caret);
    setQuery(found ? { text: found.query, start: found.start } : null);
    setHighlight(0);
  }, []);

  const insert = useCallback(
    async (snippet: SlashSnippet) => {
      const ta = textareaRef.current;
      const active = query;
      if (!ta || !active) return;
      setQuery(null);
      const { to, mode } = useComposeStore.getState();
      const use = mode === 'new' || mode === 'editDraft' ? 'new' : 'reply';
      setBusy(true);
      try {
        const text = await snippet.resolve({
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
        const body = useComposeStore.getState().body;
        const caret = ta.selectionStart;
        const next = body.slice(0, active.start) + text + body.slice(caret);
        commit({ text: next, caret: active.start + text.length });
      } finally {
        setBusy(false);
      }
    },
    [account, commit, query, textareaRef]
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
        setQuery(null);
        return true;
      }
      return false;
    },
    [highlight, insert, isOpen, matches]
  );

  return { isOpen, matches, highlight, setHighlight, busy, insert, onTextChange, onKeyDown, close: () => setQuery(null) };
}
