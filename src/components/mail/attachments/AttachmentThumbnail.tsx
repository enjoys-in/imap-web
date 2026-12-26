'use client';

import React, { useState } from 'react';
import { THUMBNAIL_MAX_BYTES, previewBlobType } from '@/lib/attachments/attachmentKind';
import type { AttachmentItem } from '@/lib/attachments/attachmentItem';
import { AttachmentTypeIcon } from './AttachmentTypeIcon';
import { useAttachmentBlob } from './useAttachmentBlob';
import { useInView } from './useInView';

/**
 * Image cards fetch their part once they scroll near the viewport and show it
 * from an object URL; other types (and images over 15 MB) show the type icon.
 */
export function AttachmentThumbnail({ item }: { item: AttachmentItem }) {
  const { info, ref, attachment } = item;
  const eligible = info.kind === 'image' && Boolean(ref) && attachment.size <= THUMBNAIL_MAX_BYTES;
  const [viewRef, inView] = useInView<HTMLDivElement>();
  const { url, status } = useAttachmentBlob(ref, eligible && inView, previewBlobType(info));
  const [broken, setBroken] = useState<string | null>(null);

  return (
    <div
      ref={viewRef}
      className="w-full h-24 flex items-center justify-center overflow-hidden rounded-t-md bg-neutral-100 dark:bg-neutral-900"
    >
      {url && broken !== url ? (
        // eslint-disable-next-line @next/next/no-img-element -- blob: URL, not optimisable
        <img
          src={url}
          alt=""
          draggable={false}
          onError={() => setBroken(url)}
          className="w-full h-full object-cover"
        />
      ) : (
        <AttachmentTypeIcon
          group={info.icon}
          className={status === 'loading' ? 'w-8 h-8 opacity-50 animate-pulse' : 'w-8 h-8'}
        />
      )}
    </div>
  );
}
