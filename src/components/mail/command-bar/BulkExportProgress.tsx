'use client';

import React from 'react';
import { Download, X } from '@/components/ui/icons';
import { useBulkExportStore } from '@/stores/useBulkExportStore';

const PHASE_LABEL = {
  listing: 'Listing messages',
  fetching: 'Downloading bodies',
  packing: 'Building archive',
} as const;

/** Floating progress card for the running bulk export, with Cancel. */
export function BulkExportProgress() {
  const job = useBulkExportStore((s) => s.job);
  const cancel = useBulkExportStore((s) => s.cancel);
  if (!job) return null;

  const percent = job.total > 0 ? Math.min(100, Math.round((job.done / job.total) * 100)) : 0;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[9980] w-[min(360px,calc(100vw-2rem))] bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg shadow-2xl p-3 text-xs"
    >
      <div className="flex items-center gap-2">
        <Download className="w-4 h-4 text-[#0078d4] shrink-0 animate-pulse" />
        <div className="flex-1 min-w-0">
          <div className="font-semibold truncate">
            Exporting {job.label} as .{job.format}
          </div>
          <div className="text-neutral-500 tabular-nums">
            {PHASE_LABEL[job.phase]} · {job.done} / {job.total || '…'}
          </div>
        </div>
        <button
          type="button"
          onClick={cancel}
          className="h-7 px-2 rounded border border-neutral-200 dark:border-neutral-600 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 flex items-center gap-1 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Cancel
        </button>
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-neutral-200 dark:bg-neutral-700 overflow-hidden">
        <div
          className="h-full bg-[#0078d4] transition-[width] duration-200"
          style={{ width: job.phase === 'listing' ? '8%' : `${percent}%` }}
        />
      </div>
    </div>
  );
}
