'use client';

import React from 'react';
import { AlertTriangle, Paperclip } from '@/components/ui/icons';

interface MissingAttachmentDialogProps {
  onSendAnyway: () => void;
  onAttach: () => void;
  onClose: () => void;
}

/** "Did you forget to attach a file?" shown before sending. */
export function MissingAttachmentDialog({ onSendAnyway, onAttach, onClose }: MissingAttachmentDialogProps) {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in"
    >
      <div className="w-full max-w-sm bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">Did you forget to attach a file?</h4>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              Your message mentions an attachment, but nothing is attached yet.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
          <button
            type="button"
            onClick={onSendAnyway}
            className="px-3 h-8 rounded-lg text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            Send anyway
          </button>
          <button
            type="button"
            onClick={onAttach}
            className="px-3.5 h-8 rounded-lg bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Paperclip className="w-3.5 h-3.5" />
            <span>Attach file</span>
          </button>
        </div>
      </div>
    </div>
  );
}
