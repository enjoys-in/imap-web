'use client';

import React from 'react';
import { ChevronLeft, ChevronRight, Download, ExternalLink, Loader2, X } from '@/components/ui/icons';
import { describeAttachmentType } from '@/lib/attachments/attachmentKind';
import type { AttachmentItem } from '@/lib/attachments/attachmentItem';
import { formatFileSize } from '@/lib/utils';
import { AttachmentTypeIcon } from './AttachmentTypeIcon';

interface AttachmentPreviewHeaderProps {
  item: AttachmentItem;
  index: number;
  total: number;
  downloading: boolean;
  onPrev: () => void;
  onNext: () => void;
  onDownload: () => void;
  onOpenInTab: () => void;
  onClose: () => void;
}

const BTN =
  'p-2 rounded-md text-neutral-200 hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-default';

export function AttachmentPreviewHeader(props: AttachmentPreviewHeaderProps) {
  const { item, index, total, downloading, onPrev, onNext, onDownload, onOpenInTab, onClose } = props;
  const { attachment, info, ref } = item;

  return (
    <header className="flex items-center gap-2 px-3 py-2 bg-black/60 text-neutral-100 border-b border-white/10">
      <AttachmentTypeIcon group={info.icon} className="w-5 h-5 hidden sm:block" />
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-semibold truncate" title={attachment.fileName}>
          {attachment.fileName}
        </h2>
        <p className="text-[0.6875rem] text-neutral-400 truncate">
          {describeAttachmentType(info)} · {formatFileSize(attachment.size)}
          {total > 1 && ` · ${index + 1} of ${total}`}
        </p>
      </div>
      {total > 1 && (
        <>
          <button type="button" onClick={onPrev} disabled={index === 0} className={BTN} title="Previous (←)" aria-label="Previous attachment">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button type="button" onClick={onNext} disabled={index === total - 1} className={BTN} title="Next (→)" aria-label="Next attachment">
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      )}
      {info.openInTab && ref && (
        <button type="button" onClick={onOpenInTab} className={BTN} title="Open in new tab" aria-label="Open in new tab">
          <ExternalLink className="w-4 h-4" />
        </button>
      )}
      <button type="button" onClick={onDownload} disabled={downloading || !ref} className={BTN} title="Download" aria-label="Download">
        {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
      </button>
      <button type="button" onClick={onClose} className={BTN} title="Close (Esc)" aria-label="Close preview">
        <X className="w-4 h-4" />
      </button>
    </header>
  );
}
