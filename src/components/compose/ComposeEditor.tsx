'use client';

import React, { useState, useRef } from 'react';
import { Link2, UploadCloud } from '@/components/ui/icons';
import { useComposeStore, useMailStore } from '@/stores';
import { useRecentAttachmentsStore } from '@/stores/useRecentAttachmentsStore';
import { useSession } from '@/components/providers/SessionProvider';
import { PromptDialog } from '@/components/ui/PromptDialog';
import { useAttachFiles } from '@/hooks/useAttachFiles';
import { MAX_ATTACHMENT_TOTAL_BYTES } from '@/lib/attachmentLimits';
import { getAutoSignature, useComposePreferences } from '@/lib/compose/composePreferences';
import { applyTextFormat, insertLink, insertText, normalizeLinkUrl, type TextEdit } from '@/lib/compose/textFormatting';
import { formatFileSize } from '@/lib/utils';
import { ComposeRichToolbar } from './ComposeRichToolbar';
import { ComposeSlashMenu } from './ComposeSlashMenu';
import { useSlashSnippets } from './useSlashSnippets';

export function ComposeEditor() {
  const body = useComposeStore((s) => s.body);
  const updateFields = useComposeStore((s) => s.updateFields);
  const attachFiles = useAttachFiles();
  const addRecent = useRecentAttachmentsStore((s) => s.addRecent);
  const mode = useComposeStore((s) => s.mode);
  const prefs = useComposePreferences();
  const { account } = useSession();

  const [isDragOver, setIsDragOver] = useState(false);
  const [canvasLight, setCanvasLight] = useState(false);
  const [importance, setImportance] = useState<'normal' | 'high' | 'low'>('normal');
  const [spellcheckOverride, setSpellcheckOverride] = useState<boolean | null>(null);
  const [linkSelection, setLinkSelection] = useState<{ start: number; end: number } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const spellcheck = spellcheckOverride ?? prefs.enableSpellcheckAsYouType;

  const selection = () => {
    const ta = textareaRef.current;
    return ta ? { start: ta.selectionStart, end: ta.selectionEnd } : { start: body.length, end: body.length };
  };

  /** Writes an edit and puts the caret after it once React has rendered. */
  const commit = (edit: TextEdit) => {
    updateFields({ body: edit.text });
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(edit.caret, edit.caret);
    });
  };

  const slash = useSlashSnippets({ textareaRef, commit });

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files?.length) {
      attachFiles(Array.from(e.dataTransfer.files)).forEach((file) => {
        addRecent({ name: file.name, size: file.size, type: file.type });
      });
    }
  };

  const handleFormat = (command: string) => {
    if (command === 'createLink') {
      setLinkSelection(selection());
      return;
    }
    if (command === 'spellCheck') {
      setSpellcheckOverride(!spellcheck);
      return;
    }
    const { start, end } = selection();
    const edit = applyTextFormat(body, start, end, command);
    if (edit) commit(edit);
  };

  const handleInsertLink = (raw: string) => {
    const url = normalizeLinkUrl(raw);
    if (!url || !linkSelection) return;
    commit(insertLink(body, linkSelection.start, linkSelection.end, url));
    setLinkSelection(null);
  };

  const handleInsertEmoji = (emoji: string) => {
    const { start, end } = selection();
    commit(insertText(body, start, end, emoji));
  };

  const handleInsertSignature = () => {
    const use = mode === 'new' || mode === 'editDraft' ? 'new' : 'reply';
    const custom = getAutoSignature(useMailStore.getState().selectedAccountId, use);
    const fallback = [account?.displayName, account?.email].filter(Boolean).join('\n');
    const text = custom || (fallback ? `--\n${fallback}` : '');
    if (text) updateFields({ body: `${body}\n\n${text}` });
  };

  const handleAttachClick = () => {
    updateFields({ isAttaching: true });
    fileInputRef.current?.click();
    // The picker steals focus; it comes back when the picker closes.
    window.addEventListener('focus', () => updateFields({ isAttaching: false }), { once: true });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateFields({ isAttaching: false });
    if (e.target.files) {
      attachFiles(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      className={`flex-1 flex flex-col min-h-0 relative transition-colors ${
        canvasLight ? 'bg-white text-neutral-900' : 'bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200'
      }`}
    >
      <ComposeRichToolbar
        onFormat={handleFormat}
        onAttachClick={handleAttachClick}
        onInsertSignature={handleInsertSignature}
        onInsertEmoji={handleInsertEmoji}
        canvasLight={canvasLight}
        onToggleCanvas={() => setCanvasLight((v) => !v)}
        importance={importance}
        onToggleImportance={(lvl) => setImportance((prev) => (prev === lvl ? 'normal' : lvl))}
      />

      <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileChange} />

      {isDragOver && (
        <div className="absolute inset-0 bg-blue-500/10 dark:bg-blue-500/20 backdrop-blur-xs border-2 border-dashed border-[#0078d4] z-20 flex flex-col items-center justify-center pointer-events-none">
          <UploadCloud className="w-10 h-10 text-[#0078d4] animate-bounce" />
          <p className="text-sm font-semibold text-[#0078d4] mt-2">Drop files here to attach</p>
          <p className="text-xs text-[#0078d4]/80 mt-0.5">
            Up to {formatFileSize(MAX_ATTACHMENT_TOTAL_BYTES)} total per message
          </p>
        </div>
      )}

      <textarea
        ref={textareaRef}
        value={body}
        spellCheck={spellcheck}
        onChange={(e) => {
          updateFields({ body: e.target.value });
          slash.onTextChange(e.target.value, e.target.selectionStart);
        }}
        onKeyDown={(e) => {
          slash.onKeyDown(e);
        }}
        onBlur={slash.close}
        placeholder="Type your message here, or / for snippets (/thanks, /meet, /sig)…"
        className="flex-1 w-full p-3 resize-none focus:outline-none text-xs md:text-sm bg-transparent placeholder:text-neutral-400 font-sans leading-relaxed"
      />

      {slash.isOpen && (
        <ComposeSlashMenu
          matches={slash.matches}
          highlight={slash.highlight}
          busy={slash.busy}
          onHover={slash.setHighlight}
          onPick={(snippet) => void slash.insert(snippet)}
        />
      )}

      <PromptDialog
        open={linkSelection !== null}
        title="Insert link"
        description="The selected text becomes the link; with nothing selected the address itself is shown."
        label="Web address or email"
        placeholder="https://… or name@domain"
        confirmText="Insert"
        icon={<Link2 className="w-5 h-5" />}
        validate={(value) => (normalizeLinkUrl(value) ? null : 'Enter an http(s) web address or an email address.')}
        onConfirm={handleInsertLink}
        onClose={() => setLinkSelection(null)}
      />
    </div>
  );
}
