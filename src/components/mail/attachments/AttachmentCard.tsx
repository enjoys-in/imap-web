'use client';

import React from 'react';
import { Download, ExternalLink, Loader2, ShieldAlert } from '@/components/ui/icons';
import type { AttachmentItem } from '@/lib/attachments/attachmentItem';
import { formatFileSize } from '@/lib/utils';
import { AttachmentThumbnail } from './AttachmentThumbnail';
import { AttachmentTypeIcon } from './AttachmentTypeIcon';

interface AttachmentCardProps {
  item: AttachmentItem;
  busy: boolean;
  onOpen: () => void;
  onDownload: () => void;
  onOpenInTab: () => void;
}

const ACTION =
  'p-1 rounded text-neutral-500 hover:text-[#0078d4] hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors cursor-pointer disabled:opacity-50';

/** One attachment tile: thumbnail or type icon, name, size, Open in new tab and Download. */
export function AttachmentCard({ item, busy, onOpen, onDownload, onOpenInTab }: AttachmentCardProps) {
  const { attachment, info, ref } = item;
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      title={`Preview ${attachment.fileName}`}
      className="group w-44 flex flex-col bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-md shadow-xs text-xs hover:border-[#0078d4] focus-visible:outline-2 focus-visible:outline-[#0078d4] transition-colors cursor-pointer"
    >
      <AttachmentThumbnail item={item} />
      <div className="flex items-center gap-2 px-2 py-1.5 border-t border-neutral-200 dark:border-neutral-700">
        <AttachmentTypeIcon group={info.icon} className="w-4 h-4" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-neutral-800 dark:text-neutral-200 truncate">{attachment.fileName}</p>
          <p className="text-[11px] text-neutral-400 flex items-center gap-1">
            {formatFileSize(attachment.size)}
            {info.dangerous && (
              <span className="inline-flex items-center gap-0.5 text-amber-600" title="This file type can run code">
                <ShieldAlert className="w-3 h-3" /> Caution
              </span>
            )}
          </p>
        </div>
        {info.openInTab && ref && (
          <button type="button" onClick={stop(onOpenInTab)} className={ACTION} title="Open in new tab" aria-label={`Open ${attachment.fileName} in new tab`}>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={stop(info.dangerous ? onOpen : onDownload)}
          disabled={busy}
          className={ACTION}
          title="Download"
          aria-label={`Download ${attachment.fileName}`}
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0078d4]" /> : <Download className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
}
