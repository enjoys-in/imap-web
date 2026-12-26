'use client';

import React, { useState } from 'react';
import { LARGE_PREVIEW_BYTES, previewBlobType } from '@/lib/attachments/attachmentKind';
import type { AttachmentItem } from '@/lib/attachments/attachmentItem';
import { attachmentStreamUrl } from '@/lib/attachments/attachmentRequest';
import { useAttachmentBlob } from '../useAttachmentBlob';
import { PreviewError, PreviewLargeGate, PreviewLoading } from './PreviewStatus';

/**
 * Audio/video stream straight from imap-api (token and api key in the query,
 * since media elements can't send headers; Range requests let them seek).
 * If streaming fails (or the device is offline) the part is downloaded as a
 * blob instead, which also uses the offline attachment cache.
 */
export function MediaPreview({ item }: { item: AttachmentItem }) {
  const { ref, info, attachment } = item;
  const streamSrc = ref ? attachmentStreamUrl(ref) : '';
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [allowLarge, setAllowLarge] = useState(false);
  const [unplayable, setUnplayable] = useState<string | null>(null);
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const useBlob = offline || failedSrc === streamSrc;
  const gated = useBlob && attachment.size > LARGE_PREVIEW_BYTES && !allowLarge;
  const fallback = useAttachmentBlob(ref, useBlob && !gated, previewBlobType(info));

  if (gated) return <PreviewLargeGate size={attachment.size} onLoad={() => setAllowLarge(true)} />;
  if (useBlob && fallback.status === 'error') {
    return <PreviewError message={fallback.error ?? 'The file could not be played.'} onRetry={fallback.retry} />;
  }
  if (useBlob && !fallback.url) return <PreviewLoading received={fallback.received} total={attachment.size} />;

  const src = useBlob ? fallback.url ?? '' : streamSrc;
  // A stream error falls back to the blob; a blob error means the format itself can't be played here.
  const onError = useBlob ? () => setUnplayable(src) : () => setFailedSrc(streamSrc);

  if (unplayable === src) {
    return (
      <p className="max-w-sm text-center text-sm text-neutral-300">
        This browser can&apos;t play this {info.kind === 'audio' ? 'audio' : 'video'} format. Download it to open it in another app.
      </p>
    );
  }

  if (info.kind === 'audio') {
    return (
      <div className="w-full max-w-xl px-4">
        <audio key={src} src={src} controls autoPlay={false} preload="metadata" onError={onError} className="w-full" />
      </div>
    );
  }
  return (
    <video
      key={src}
      src={src}
      controls
      preload="metadata"
      playsInline
      onError={onError}
      className="max-w-full max-h-full rounded-sm bg-black"
    />
  );
}
