'use client';

import React from 'react';
import { AlertCircle, Eye, Loader2, RefreshCw } from '@/components/ui/icons';
import { formatFileSize } from '@/lib/utils';

export const PREVIEW_BUTTON =
  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-accent text-white hover:bg-accent-hover transition-colors cursor-pointer';

/** Streamed-bytes progress while a part downloads. */
export function PreviewLoading({ received, total }: { received: number; total: number }) {
  const percent = total > 0 ? Math.min(100, Math.round((received / total) * 100)) : 0;
  return (
    <div className="flex flex-col items-center gap-3 text-xs text-neutral-300" role="status" aria-live="polite">
      <Loader2 className="w-6 h-6 animate-spin" />
      <div className="w-56 h-1.5 rounded-full bg-white/15 overflow-hidden">
        <div className="h-full bg-[#4aa3ff] transition-[width] duration-150" style={{ width: `${percent}%` }} />
      </div>
      <span>
        {formatFileSize(received)}
        {total > 0 && ` of ${formatFileSize(total)}`}
      </span>
    </div>
  );
}

export function PreviewError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center text-sm text-neutral-200">
      <AlertCircle className="w-7 h-7 text-rose-400" />
      <p>Couldn&apos;t load the preview.</p>
      <p className="text-xs text-neutral-400 max-w-sm">{message}</p>
      <button type="button" onClick={onRetry} className={PREVIEW_BUTTON}>
        <RefreshCw className="w-3.5 h-3.5" /> Try again
      </button>
    </div>
  );
}

/** Large parts are only downloaded for preview on request. */
export function PreviewLargeGate({ size, onLoad }: { size: number; onLoad: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center text-sm text-neutral-200">
      <p>
        This attachment is <strong>{formatFileSize(size)}</strong>. Previewing downloads the whole file.
      </p>
      <button type="button" onClick={onLoad} className={PREVIEW_BUTTON}>
        <Eye className="w-3.5 h-3.5" /> Load preview
      </button>
    </div>
  );
}
