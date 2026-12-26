'use client';

import React from 'react';
import { Download, ShieldAlert } from '@/components/ui/icons';
import { describeAttachmentType } from '@/lib/attachments/attachmentKind';
import type { AttachmentItem } from '@/lib/attachments/attachmentItem';
import { formatFileSize } from '@/lib/utils';
import { AttachmentTypeIcon } from '../AttachmentTypeIcon';
import { PREVIEW_BUTTON } from './PreviewStatus';

/** Warning shown before a file type that can run code is saved. */
export function DangerNotice({ onDownload, onCancel }: { onDownload: () => void; onCancel?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-start gap-3 rounded-lg border border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
      <ShieldAlert className="w-5 h-5 shrink-0 text-amber-600" />
      <div className="flex-1 min-w-[12rem] space-y-1">
        <p className="font-semibold">This type of file can harm your device</p>
        <p>Programs, scripts, web pages and macro-enabled documents can run code when opened. Only download it if you trust the sender and expected this file.</p>
      </div>
      <div className="flex gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded-md font-semibold hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer">
            Cancel
          </button>
        )}
        <button type="button" onClick={onDownload} className="px-3 py-1.5 rounded-md font-semibold bg-amber-600 text-white hover:bg-amber-700 cursor-pointer">
          Download anyway
        </button>
      </div>
    </div>
  );
}

/** For types with no preview (Office files, archives, programs…): what it is, how big, and Download. */
export function FileInfoCard({ item, reason, onDownload }: { item: AttachmentItem; reason: string; onDownload: () => void }) {
  const { attachment, info } = item;
  return (
    <div className="w-full max-w-md rounded-xl bg-white dark:bg-[#1f1f1f] text-neutral-900 dark:text-neutral-100 shadow-xl p-6 space-y-4 text-center">
      <div className="mx-auto w-16 h-16 rounded-2xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center">
        <AttachmentTypeIcon group={info.icon} className="w-8 h-8" />
      </div>
      <div className="space-y-0.5">
        <p className="font-semibold text-sm break-all">{attachment.fileName}</p>
        <p className="text-xs text-neutral-500">
          {describeAttachmentType(info)} · {formatFileSize(attachment.size)}
        </p>
      </div>
      <p className="text-xs text-neutral-500">{reason}</p>
      {info.dangerous ? (
        <div className="text-left">
          <DangerNotice onDownload={onDownload} />
        </div>
      ) : (
        <button type="button" onClick={onDownload} className={PREVIEW_BUTTON}>
          <Download className="w-3.5 h-3.5" /> Download
        </button>
      )}
    </div>
  );
}
