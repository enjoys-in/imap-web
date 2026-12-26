'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Bold, Image as ImageIcon, Italic, Link2, RemoveFormatting, Underline } from '@/components/ui/icons';
import type { RichSignature } from '@/stores/useMailMetaStore';
import { isWebUrl } from '@/lib/signatures';
import { SETTINGS_BUTTON_CLASS, SETTINGS_INPUT_CLASS } from '@/components/settings/ui';

interface SignatureEditorProps {
  /** Mount with `key={signature.id}`: the editor owns its content after mounting. */
  signature: RichSignature;
  onChange: (patch: { html: string; text: string }) => void;
}

type UrlMode = 'link' | 'image' | null;

const TOOL_CLASS = 'p-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer text-neutral-600 dark:text-neutral-300';

/** Rich-text signature editor with bold/italic/underline, links and image URLs. */
export function SignatureEditor({ signature, onChange }: SignatureEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [urlMode, setUrlMode] = useState<UrlMode>(null);
  const [url, setUrl] = useState('');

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

  return (
    <div className="border border-neutral-200 dark:border-neutral-800 rounded-md bg-white dark:bg-[#1a1a1a]">
      <div className="flex flex-wrap items-center gap-0.5 p-1 border-b border-neutral-200 dark:border-neutral-800">
        <button type="button" onClick={() => exec('bold')} title="Bold" aria-label="Bold" className={TOOL_CLASS}><Bold className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => exec('italic')} title="Italic" aria-label="Italic" className={TOOL_CLASS}><Italic className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => exec('underline')} title="Underline" aria-label="Underline" className={TOOL_CLASS}><Underline className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => setUrlMode(urlMode === 'link' ? null : 'link')} title="Link" aria-label="Insert link" className={TOOL_CLASS}><Link2 className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => setUrlMode(urlMode === 'image' ? null : 'image')} title="Image from URL" aria-label="Insert image" className={TOOL_CLASS}><ImageIcon className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => exec('removeFormat')} title="Clear formatting" aria-label="Clear formatting" className={TOOL_CLASS}><RemoveFormatting className="w-3.5 h-3.5" /></button>
      </div>
      {urlMode && (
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
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={`${signature.name} signature`}
        onInput={emit}
        className="min-h-[120px] p-3 text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none leading-relaxed [&_a]:text-[#0078d4] [&_a]:underline [&_img]:max-h-24"
      />
    </div>
  );
}
