'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { LARGE_PREVIEW_BYTES, TEXT_PREVIEW_MAX_BYTES, isTextKind, needsBlob, previewBlobType } from '@/lib/attachments/attachmentKind';
import { openBlobInTab } from '@/lib/attachments/attachmentActions';
import type { AttachmentItem } from '@/lib/attachments/attachmentItem';
import { AttachmentPreviewBody } from './AttachmentPreviewBody';
import { AttachmentPreviewHeader } from './AttachmentPreviewHeader';
import { DangerNotice } from './previewers/FileInfoCard';
import { useAttachmentBlob } from './useAttachmentBlob';
import { usePreviewKeys } from './usePreviewKeys';

interface AttachmentPreviewModalProps {
  items: AttachmentItem[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  busyId: string | null;
  onDownload: (item: AttachmentItem) => void;
  onOpenInTab: (item: AttachmentItem) => void;
}

/** Full-screen attachment viewer with prev/next across the message's attachments. */
export function AttachmentPreviewModal(props: AttachmentPreviewModalProps) {
  const { items, index, onIndexChange, onClose, busyId, onDownload, onOpenInTab } = props;
  const item = items[index];
  const id = item?.attachment.id ?? '';
  const [largeAllowed, setLargeAllowed] = useState<ReadonlySet<string>>(() => new Set());
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const info = item?.info;
  const size = item?.attachment.size ?? 0;
  const wantsBlob = Boolean(info && needsBlob(info.kind) && !(isTextKind(info.kind) && size > TEXT_PREVIEW_MAX_BYTES));
  const gated = wantsBlob && size > LARGE_PREVIEW_BYTES && !largeAllowed.has(id);
  const data = useAttachmentBlob(item?.ref ?? null, wantsBlob && !gated, info ? previewBlobType(info) : '');

  const prev = useCallback(() => onIndexChange(Math.max(0, index - 1)), [index, onIndexChange]);
  const next = useCallback(() => onIndexChange(Math.min(items.length - 1, index + 1)), [index, items.length, onIndexChange]);
  const confirming = confirmingId === id;
  usePreviewKeys(Boolean(item), {
    onPrev: prev,
    onNext: next,
    onClose: () => (confirming ? setConfirmingId(null) : onClose()),
  });

  // Return focus to whatever opened the viewer (the attachment card) when it closes.
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));
  useEffect(() => () => opener?.focus(), [opener]);
  const focusDialog = useCallback((node: HTMLDivElement | null) => node?.focus(), []);

  if (!item || !info) return null;

  // Used where the warning is already on screen (or the type is harmless).
  const downloadNow = () => {
    setConfirmingId(null);
    onDownload(item);
  };
  const download = () => {
    if (info.dangerous && !confirming) {
      setConfirmingId(id);
      return;
    }
    downloadNow();
  };
  // A preview already in memory opens synchronously (no popup blocker); otherwise fetch into a fresh tab.
  const openInTab = () => (data.blob ? openBlobInTab(data.blob, previewBlobType(info)) : onOpenInTab(item));

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preview of ${item.attachment.fileName}`}
      tabIndex={-1}
      ref={focusDialog}
      className="always-dark fixed inset-0 z-[9995] flex flex-col bg-neutral-950/90 backdrop-blur-xs outline-none animate-in fade-in duration-150"
    >
      <AttachmentPreviewHeader
        item={item}
        index={index}
        total={items.length}
        downloading={busyId === id}
        onPrev={prev}
        onNext={next}
        onDownload={download}
        onOpenInTab={openInTab}
        onClose={onClose}
      />
      {confirming && (
        <div className="px-3 pt-3">
          <DangerNotice onDownload={download} onCancel={() => setConfirmingId(null)} />
        </div>
      )}
      <div
        className="flex-1 min-h-0 flex items-center justify-center p-2 sm:p-6"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <AttachmentPreviewBody
          key={id}
          item={item}
          data={data}
          gated={gated}
          onLoadLarge={() => setLargeAllowed((set) => new Set(set).add(id))}
          onDownload={downloadNow}
          onOpenInTab={openInTab}
        />
      </div>
    </div>,
    document.body
  );
}
