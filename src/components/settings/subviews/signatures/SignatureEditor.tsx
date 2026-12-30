'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter, AlignLeft, AlignRight, Bold, FileCode, Image as ImageIcon, Italic, Link2, List, ListOrdered,
  RemoveFormatting, Strikethrough, Underline,
} from '@/components/ui/icons';
import type { RichSignature } from '@/stores/useMailMetaStore';
import { cleanSignatureHtml, isWebUrl } from '@/lib/signatures';
import { SETTINGS_BUTTON_CLASS, SETTINGS_INPUT_CLASS } from '@/components/settings/ui';
import { cn } from '@/lib/utils';

interface SignatureEditorProps {
  /** Mount with `key={signature.id}`: the editor owns its content after mounting. */
  signature: RichSignature;
  onChange: (patch: { html: string; text: string }) => void;
}

type UrlMode = 'link' | 'image' | null;

const TOOL_CLASS =
  'p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-hover cursor-pointer text-neutral-600 dark:text-neutral-300 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent';

/** Plain text pasted that is HTML code (a signature generator's "Copy HTML", a code editor). */
function looksLikeHtml(text: string): boolean {
  const t = text.trim();
  if (!/^<[a-z!][\s\S]*>$/i.test(t)) return false;
  return new DOMParser().parseFromString(t, 'text/html').body.querySelector('*') !== null;
}

/** Plain text as HTML: escaped, line breaks kept. */
function textAsHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML.replace(/\r?\n/g, '<br>');
}

function ToolButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      // Keeps the selection in the signature while formatting.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={label}
      aria-label={label}
      disabled={disabled}
      className={TOOL_CLASS}
    >
      {children}
    </button>
  );
}

const textOf = (html: string): string => {
  const div = document.createElement('div');
  div.innerHTML = html;
  return (div.innerText || div.textContent || '').trim();
};

/**
 * Signature editor, as in airsend-mail-client: write it with the toolbar, or
 * paste one. Formatted content (a web page, Word, Gmail, a signature
 * generator's preview) and HTML code alike come in as the signature they make,
 * cleaned; other text as text. "HTML" shows the code to edit or paste into.
 * The writing area is white, as most recipients see a signature.
 */
export function SignatureEditor({ signature, onChange }: SignatureEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [urlMode, setUrlMode] = useState<UrlMode>(null);
  const [url, setUrl] = useState('');
  /** The HTML code view's text; null in the formatted view. */
  const [source, setSource] = useState<string | null>(null);

  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = signature.html;
    // Only on mount: later edits come from the editor itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emit = () => {
    if (editorRef.current) onChange({ html: editorRef.current.innerHTML, text: editorRef.current.innerText.trim() });
  };

  const exec = (command: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    emit();
  };

  const applyUrl = () => {
    if (!isWebUrl(url) || !urlMode) return;
    exec(urlMode === 'link' ? 'createLink' : 'insertImage', url.trim());
    setUrl('');
    setUrlMode(null);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const editor = editorRef.current;
    if (!editor) return;
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    if (!html && !text) return; // e.g. an image file: the browser's own paste
    e.preventDefault();
    // HTML code copied from a code editor also carries a highlighted copy of the code: the code wins.
    const isCode =
      looksLikeHtml(text) &&
      (!html || (new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '').includes('<'));
    const markup = isCode ? cleanSignatureHtml(text) : html ? cleanSignatureHtml(html) : textAsHtml(text);
    if (!markup) return;

    const selection = document.getSelection();
    let range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    if (!range || !editor.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
    }
    range.deleteContents();
    const fragment = range.createContextualFragment(markup);
    const last = fragment.lastChild;
    range.insertNode(fragment);
    if (last) {
      const caret = document.createRange();
      caret.setStartAfter(last);
      caret.collapse(true);
      selection?.removeAllRanges();
      selection?.addRange(caret);
    }
    emit();
  };

  /** Into the HTML code view, or back to the formatted one with the code as written (cleaned). */
  const toggleSource = () => {
    const editor = editorRef.current;
    if (!editor) return;
    if (source === null) {
      setUrlMode(null);
      setSource(editor.innerHTML);
      return;
    }
    const clean = cleanSignatureHtml(source);
    editor.innerHTML = clean;
    onChange({ html: clean, text: textOf(clean) });
    setSource(null);
  };

  const handleSourceChange = (code: string) => {
    setSource(code);
    const clean = cleanSignatureHtml(code);
    onChange({ html: clean, text: textOf(clean) });
  };

  const inCode = source !== null;
  const divider = <span className="w-px h-4 bg-neutral-200 dark:bg-neutral-700 mx-0.5" aria-hidden="true" />;

  return (
    <div className="border border-neutral-200 dark:border-neutral-800 rounded-md overflow-hidden bg-white dark:bg-surface">
      <div className="flex flex-wrap items-center gap-0.5 p-1 border-b border-neutral-200 dark:border-neutral-800">
        <ToolButton label="Bold" disabled={inCode} onClick={() => exec('bold')}><Bold className="w-3.5 h-3.5" /></ToolButton>
        <ToolButton label="Italic" disabled={inCode} onClick={() => exec('italic')}><Italic className="w-3.5 h-3.5" /></ToolButton>
        <ToolButton label="Underline" disabled={inCode} onClick={() => exec('underline')}><Underline className="w-3.5 h-3.5" /></ToolButton>
        <ToolButton label="Strikethrough" disabled={inCode} onClick={() => exec('strikeThrough')}><Strikethrough className="w-3.5 h-3.5" /></ToolButton>
        {divider}
        <ToolButton label="Bulleted list" disabled={inCode} onClick={() => exec('insertUnorderedList')}><List className="w-3.5 h-3.5" /></ToolButton>
        <ToolButton label="Numbered list" disabled={inCode} onClick={() => exec('insertOrderedList')}><ListOrdered className="w-3.5 h-3.5" /></ToolButton>
        {divider}
        <ToolButton label="Align left" disabled={inCode} onClick={() => exec('justifyLeft')}><AlignLeft className="w-3.5 h-3.5" /></ToolButton>
        <ToolButton label="Align center" disabled={inCode} onClick={() => exec('justifyCenter')}><AlignCenter className="w-3.5 h-3.5" /></ToolButton>
        <ToolButton label="Align right" disabled={inCode} onClick={() => exec('justifyRight')}><AlignRight className="w-3.5 h-3.5" /></ToolButton>
        {divider}
        <ToolButton label="Insert link" disabled={inCode} onClick={() => setUrlMode(urlMode === 'link' ? null : 'link')}><Link2 className="w-3.5 h-3.5" /></ToolButton>
        <ToolButton label="Image from URL" disabled={inCode} onClick={() => setUrlMode(urlMode === 'image' ? null : 'image')}><ImageIcon className="w-3.5 h-3.5" /></ToolButton>
        <ToolButton label="Clear formatting" disabled={inCode} onClick={() => exec('removeFormat')}><RemoveFormatting className="w-3.5 h-3.5" /></ToolButton>
        <button
          type="button"
          onClick={toggleSource}
          title={inCode ? 'Back to formatted text' : 'Edit or paste HTML'}
          aria-label={inCode ? 'Back to formatted text' : 'Edit or paste HTML'}
          aria-pressed={inCode}
          className={cn(TOOL_CLASS, 'ml-auto flex items-center gap-1 text-[0.6875rem] font-medium', inCode && 'bg-neutral-100 dark:bg-hover text-accent-fg')}
        >
          <FileCode className="w-3.5 h-3.5" />
          <span>HTML</span>
        </button>
      </div>
      {urlMode && !inCode && (
        <div className="flex items-center gap-2 p-2 border-b border-neutral-200 dark:border-neutral-800">
          <input
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyUrl();
              }
            }}
            placeholder={urlMode === 'link' ? 'https://example.com' : 'https://example.com/logo.png'}
            aria-label={urlMode === 'link' ? 'Link address' : 'Image address'}
            className={`${SETTINGS_INPUT_CLASS} flex-1`}
          />
          <button type="button" onClick={applyUrl} disabled={!isWebUrl(url)} className={SETTINGS_BUTTON_CLASS}>
            {urlMode === 'link' ? 'Add link' : 'Add image'}
          </button>
        </div>
      )}
      {/* Stays mounted in the code view (hidden), so the formatted view comes back as it was. */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={`${signature.name} signature`}
        onInput={emit}
        onPaste={handlePaste}
        className={cn(
          'min-h-[140px] max-h-[420px] overflow-auto p-3 text-sm bg-white text-neutral-900 [color-scheme:light] focus:outline-none leading-relaxed [&_a]:text-[#0b57d0] [&_a]:underline [&_img]:max-w-full [&_img]:h-auto [&_table]:max-w-full',
          inCode && 'hidden'
        )}
      />
      {inCode && (
        <textarea
          value={source ?? ''}
          onChange={(e) => handleSourceChange(e.target.value)}
          spellCheck={false}
          dir="ltr"
          aria-label="Signature HTML"
          placeholder="Paste your signature's HTML here, e.g. <table>…</table>"
          className="block w-full min-h-[200px] resize-y p-3 font-mono text-xs bg-white text-neutral-900 [color-scheme:light] outline-none border-0"
        />
      )}
      <p className="px-3 py-1.5 text-[0.6875rem] text-neutral-500 dark:text-neutral-400 border-t border-neutral-200 dark:border-neutral-800">
        Type it, or paste a signature: copied from a web page, Word, Gmail or a signature generator, or as HTML code
        (in the box or under HTML). Scripts and forms are removed.
      </p>
    </div>
  );
}
