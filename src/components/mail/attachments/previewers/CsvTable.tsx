'use client';

import React, { useMemo } from 'react';
import { parseCsv } from '@/lib/attachments/csv';

const MAX_ROWS = 500;

/** First 500 rows of a CSV/TSV as a plain table; the first row is the header. */
export function CsvTable({ text, tab }: { text: string; tab: boolean }) {
  const { rows, truncated } = useMemo(
    () => parseCsv(text, { delimiter: tab ? '\t' : undefined, maxRows: MAX_ROWS + 1 }),
    [text, tab]
  );
  const [header, ...body] = rows;
  const shown = body.slice(0, MAX_ROWS);
  const more = truncated || body.length > MAX_ROWS;
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);

  if (!header) return <p className="p-6 text-sm text-neutral-400">This file is empty.</p>;

  const cells = (row: string[]) => Array.from({ length: width }, (_, i) => row[i] ?? '');

  return (
    <div className="w-full h-full overflow-auto bg-white dark:bg-[#1b1b1b] text-neutral-900 dark:text-neutral-100">
      <table className="min-w-full text-xs border-collapse font-mono">
        <thead className="sticky top-0 bg-neutral-100 dark:bg-neutral-800">
          <tr>
            <th className="px-2 py-1.5 text-right text-neutral-400 font-normal border-b border-neutral-200 dark:border-neutral-700">#</th>
            {cells(header).map((cell, i) => (
              <th key={i} className="px-2 py-1.5 text-left font-semibold whitespace-nowrap border-b border-neutral-200 dark:border-neutral-700">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((row, r) => (
            <tr key={r} className="odd:bg-neutral-50 dark:odd:bg-neutral-900/40">
              <td className="px-2 py-1 text-right text-neutral-400 select-none">{r + 1}</td>
              {cells(row).map((cell, i) => (
                <td key={i} className="px-2 py-1 whitespace-pre max-w-[28rem] truncate" title={cell}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {more && (
        <p className="px-3 py-2 text-xs text-neutral-500 border-t border-neutral-200 dark:border-neutral-700">
          Showing the first {MAX_ROWS} rows. Download the file to see the rest.
        </p>
      )}
    </div>
  );
}
