'use client';

import React, { useState } from 'react';
import { Copy, Check, Download, Loader2 } from '@/components/ui/icons';
import { useToastStore } from '@/stores';
import { saveBlob, safeFileName } from '@/lib/export/download';
import { formatFileSize } from '@/lib/utils';

/** Rendering many megabytes in a <pre> freezes the tab; longer sources are cut for display only. */
const MAX_DISPLAY_CHARS = 1_000_000;

interface MessageSourceViewProps {
  bytes: Uint8Array | null;
  text: string | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  subject?: string;
}

const BUTTON = 'h-7 px-2 rounded border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center gap-1 text-xs cursor-pointer';

/** The full RFC 822 message as stored on the server, with Copy and Download (.eml). */
export function MessageSourceView({ bytes, text, loading, error, onRetry, subject }: MessageSourceViewProps) {
  const [copied, setCopied] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-neutral-500" aria-busy="true">
        <Loader2 className="w-4 h-4 animate-spin text-[#0078d4]" />
        Loading the full message from the server…
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-3">
        <span>{error}</span>
        <button type="button" onClick={onRetry} className="px-2 py-1 rounded bg-red-600 text-white font-semibold cursor-pointer">
          Retry
        </button>
      </div>
    );
  }
  if (!bytes || text === null) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      useToastStore.getState().addToast({ title: 'Copy failed', description: 'The browser blocked clipboard access.', type: 'error' });
    }
  };

  // The bytes are exactly what the server stores, so they are a valid .eml file.
  const download = () => saveBlob(new Blob([bytes as BlobPart], { type: 'message/rfc822' }), `${safeFileName(subject)}.eml`);
  const truncated = text.length > MAX_DISPLAY_CHARS;

  return (
    <section className="flex flex-col min-h-0 flex-1">
      <div className="flex items-center justify-between mb-2 gap-2">
        <p className="text-[11px] text-neutral-500">
          Complete message as stored on the IMAP server ({formatFileSize(bytes.length)}), including every part and attachment.
          {truncated && ' Only the beginning is shown; Copy and Download include all of it.'}
        </p>
        <div className="flex items-center gap-1 shrink-0">
          <button type="button" onClick={copy} className={BUTTON}>
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button type="button" onClick={download} className={BUTTON}>
            <Download className="w-3.5 h-3.5" />
            Download (.eml)
          </button>
        </div>
      </div>
      <pre className="flex-1 min-h-[240px] overflow-auto rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-3 text-[11px] leading-relaxed font-mono text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap break-all select-text">
        {truncated ? text.slice(0, MAX_DISPLAY_CHARS) : text}
      </pre>
    </section>
  );
}
