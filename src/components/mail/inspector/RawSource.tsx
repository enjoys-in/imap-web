'use client';

import React, { useState } from 'react';
import { Copy, Check, Download } from '@/components/ui/icons';
import { useToastStore } from '@/stores';
import { saveBlob, safeFileName } from '@/lib/export/download';

interface RawSourceProps {
  raw: string;
  subject?: string;
}

export function RawSource({ raw, subject }: RawSourceProps) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(raw);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      useToastStore.getState().addToast({ title: 'Copy failed', description: 'The browser blocked clipboard access.', type: 'error' });
    }
  };

  const download = () => {
    saveBlob(new Blob([raw], { type: 'text/plain;charset=utf-8' }), `${safeFileName(subject)}-headers.txt`);
  };

  return (
    <section className="flex flex-col min-h-0 flex-1">
      <div className="flex items-center justify-between mb-2 gap-2">
        <p className="text-[11px] text-neutral-500">
          Complete header block as stored on the IMAP server. The Source tab has the full message, body and attachments included.
        </p>
        <div className="flex items-center gap-1 shrink-0">
          <button type="button" onClick={copy} className="h-7 px-2 rounded border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center gap-1 text-xs cursor-pointer">
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button type="button" onClick={download} className="h-7 px-2 rounded border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center gap-1 text-xs cursor-pointer">
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
        </div>
      </div>
      <pre className="flex-1 min-h-[240px] overflow-auto rounded-lg bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-3 text-[11px] leading-relaxed font-mono text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap break-all select-text">
        {raw}
      </pre>
    </section>
  );
}
