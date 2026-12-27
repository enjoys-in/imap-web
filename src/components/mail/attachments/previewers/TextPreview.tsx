'use client';

import React, { useMemo, useState } from 'react';
import { Hash, Loader2 } from '@/components/ui/icons';
import type { AttachmentTypeInfo } from '@/lib/attachments/attachmentKind';
import { prettyJson } from '@/lib/attachments/textDecode';
import { cn } from '@/lib/utils';
import { useDecodedText } from '../useDecodedText';
import { CsvTable } from './CsvTable';

/**
 * Text, code, logs, XML/HTML source and .eml as plain monospace text (always
 * as text nodes, never parsed as markup), JSON pretty-printed, CSV as a table.
 */
export function TextPreview({ blob, info }: { blob: Blob; info: AttachmentTypeInfo }) {
  const decoded = useDecodedText(blob);
  const [numbers, setNumbers] = useState(true);
  const [asTable, setAsTable] = useState(true);

  const body = useMemo(() => {
    if (!decoded) return '';
    if (info.kind === 'json') return prettyJson(decoded.text) ?? decoded.text;
    return decoded.text;
  }, [decoded, info.kind]);
  const lineNumbers = useMemo(() => {
    if (!numbers || !body) return '';
    const count = body.split('\n').length;
    return Array.from({ length: count }, (_, i) => i + 1).join('\n');
  }, [body, numbers]);

  if (!decoded) return <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />;

  const isCsv = info.kind === 'csv';
  const toggle = 'px-2 py-1 rounded text-[0.6875rem] font-medium cursor-pointer transition-colors';

  return (
    <div className="w-full h-full flex flex-col rounded-sm overflow-hidden bg-white dark:bg-surface text-neutral-900 dark:text-neutral-100">
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-neutral-200 dark:border-neutral-800 text-[0.6875rem] text-neutral-500">
        <span className="uppercase tracking-wide">{decoded.encoding}</span>
        <span className="flex-1" />
        {isCsv && (
          <button type="button" onClick={() => setAsTable((v) => !v)} className={cn(toggle, 'hover:bg-neutral-100 dark:hover:bg-hover')}>
            {asTable ? 'Show raw text' : 'Show as table'}
          </button>
        )}
        {(!isCsv || !asTable) && (
          <button
            type="button"
            onClick={() => setNumbers((v) => !v)}
            aria-pressed={numbers}
            className={cn(toggle, 'inline-flex items-center gap-1', numbers ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200' : 'hover:bg-neutral-100 dark:hover:bg-hover')}
          >
            <Hash className="w-3 h-3" /> Line numbers
          </button>
        )}
      </div>
      {isCsv && asTable ? (
        <div className="flex-1 min-h-0">
          <CsvTable text={decoded.text} tab={info.extension === 'tsv'} />
        </div>
      ) : (
        <div data-code className="flex-1 min-h-0 overflow-auto flex text-xs leading-5 font-mono">
          {numbers && (
            <pre aria-hidden className="sticky left-0 shrink-0 px-3 py-2 text-right text-neutral-400 bg-neutral-50 dark:bg-neutral-900 select-none border-r border-neutral-200 dark:border-neutral-800">
              {lineNumbers}
            </pre>
          )}
          <pre className="flex-1 px-3 py-2 whitespace-pre">{body || ' '}</pre>
        </div>
      )}
    </div>
  );
}
