'use client';

import React, { useState } from 'react';
import { TEXT_PREVIEW_MAX_BYTES, isTextKind } from '@/lib/attachments/attachmentKind';
import type { AttachmentItem } from '@/lib/attachments/attachmentItem';
import type { AttachmentBlob } from './useAttachmentBlob';
import { FileInfoCard } from './previewers/FileInfoCard';
import { ImagePreview } from './previewers/ImagePreview';
import { MediaPreview } from './previewers/MediaPreview';
import { PdfPreview } from './previewers/PdfPreview';
import { PreviewError, PreviewLargeGate, PreviewLoading } from './previewers/PreviewStatus';
import { CalendarPreview, VCardPreview } from './previewers/StructuredPreview';
import { TextPreview } from './previewers/TextPreview';

interface AttachmentPreviewBodyProps {
  item: AttachmentItem;
  data: AttachmentBlob;
  /** The part is large and waits for "Load preview". */
  gated: boolean;
  onLoadLarge: () => void;
  onDownload: () => void;
  onOpenInTab: () => void;
}

/** Picks the renderer for one attachment. */
export function AttachmentPreviewBody({ item, data, gated, onLoadLarge, onDownload, onOpenInTab }: AttachmentPreviewBodyProps) {
  const { attachment, info, ref } = item;
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const card = (reason: string) => <FileInfoCard item={item} reason={reason} onDownload={onDownload} />;

  if (!ref) return card('This attachment can be opened once the message has finished syncing.');
  if (info.kind === 'audio' || info.kind === 'video') return <MediaPreview item={item} />;
  if (info.kind === 'other') return card('There is no preview for this type of file.');
  if (isTextKind(info.kind) && attachment.size > TEXT_PREVIEW_MAX_BYTES) {
    return card('This file is too large to preview as text (over 2 MB).');
  }
  if (gated) return <PreviewLargeGate size={attachment.size} onLoad={onLoadLarge} />;
  if (data.status === 'error') return <PreviewError message={data.error ?? 'Unknown error'} onRetry={data.retry} />;
  if (!data.url || !data.blob) return <PreviewLoading received={data.received} total={attachment.size} />;

  switch (info.kind) {
    case 'image':
      return brokenUrl === data.url ? (
        card('This image could not be displayed. It may be damaged or in a format this browser does not support.')
      ) : (
        <ImagePreview url={data.url} name={attachment.fileName} onBroken={() => setBrokenUrl(data.url)} />
      );
    case 'pdf':
      return <PdfPreview url={data.url} name={attachment.fileName} onOpenInTab={onOpenInTab} onDownload={onDownload} />;
    case 'calendar':
      return <CalendarPreview blob={data.blob} />;
    case 'vcard':
      return <VCardPreview blob={data.blob} />;
    default:
      return <TextPreview blob={data.blob} info={info} />;
  }
}
