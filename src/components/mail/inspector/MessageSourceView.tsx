'use client';

import React, { useState } from 'react';
import { Copy, Check, Download, Loader2 } from '@/components/ui/icons';
import { useToastStore } from '@/stores';
import { formatFileSize } from '@/lib/utils';

interface MessageSourceViewProps {
  /** The bytes shown: the whole message, or its first part when `truncated`. */
  bytes: Uint8Array | null;
  /** Size of the whole message, when the server reported it. */
  totalBytes: number | null;
  truncated: boolean;
  text: string | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  /** Streams the complete original (.eml) to disk. */
  onDownloadOriginal: () => void;
  downloading: boolean;
}

const BUTTON =
  'h-7 px-2 rounded border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-hover flex items-center gap-1 text-xs cursor-pointer disabled:opacity-60 disabled:cursor-wait';

/** The RFC 822 message as stored on the server (its first 512 KB for large ones), with Copy and Download original. */
export function MessageSourceView({
  bytes,
  totalBytes,
  truncated,
  text,
  loading,
  error,
  onRetry,
  onDownloadOriginal,
  downloading,
}: MessageSourceViewProps) {
  const [copied, setCopied] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-neutral-500" aria-busy="true">
        <Loader2 className="w-4 h-4 animate-spin text-accent-fg" />
        Loading the message source from the server…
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

  const shown = formatFileSize(bytes.length);
  const note = truncated
    ? `Showing the first ${shown}${totalBytes ? ` of ${formatFileSize(totalBytes)}` : ''}. Copy copies what is shown; Download original saves the complete message.`
    : `Complete message as stored on the IMAP server (${shown}), including every part and attachment.`;

  return (
    <section className="flex flex-col min-h-0 flex-1">
      <div className="flex items-center justify-between mb-2 gap-2">
        <p className="text-[0.6875rem] text-neutral-500">{note}</p>
        <div className="flex items-center gap-1 shrink-0">
          <button type="button" onClick={copy} className={BUTTON}>
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button type="button" onClick={onDownloadOriginal} disabled={downloading} className={BUTTON}>
            {downloading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Download original (.eml)
          </button>
        </div>
      </div>
      <pre className="flex-1 min-h-[240px] overflow-auto rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-3 text-[0.6875rem] leading-relaxed font-mono text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap break-all select-text">
        {text}
      </pre>
    </section>
  );
}
