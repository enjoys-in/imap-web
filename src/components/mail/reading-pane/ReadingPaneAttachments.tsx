'use client';

import React, { useMemo, useState } from 'react';
import { MailAttachment } from '@/types';
import { toAttachmentItems } from '@/lib/attachments/attachmentItem';
import { AttachmentCard } from '@/components/mail/attachments/AttachmentCard';
import { AttachmentPreviewModal } from '@/components/mail/attachments/AttachmentPreviewModal';
import { useAttachmentActions } from '@/components/mail/attachments/useAttachmentActions';

interface ReadingPaneAttachmentsProps {
  attachments?: MailAttachment[];
  folder?: string;
  uid?: string | number;
}

/** A message's attachments as cards; clicking one opens the preview viewer. */
export function ReadingPaneAttachments({
  attachments,
  folder = 'INBOX',
  uid,
}: ReadingPaneAttachmentsProps) {
  const items = useMemo(() => toAttachmentItems(attachments ?? [], folder, uid), [attachments, folder, uid]);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const { busyId, download, openInTab } = useAttachmentActions();

  if (items.length === 0) return null;

  return (
    <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/30">
      <div className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">
        Attachments ({items.length})
      </div>

      <div className="flex flex-wrap gap-2">
        {items.map((item, index) => (
          <AttachmentCard
            key={item.attachment.id}
            item={item}
            busy={busyId === item.attachment.id}
            onOpen={() => setPreviewIndex(index)}
            onDownload={() => void download(item)}
            onOpenInTab={() => void openInTab(item)}
          />
        ))}
      </div>

      {previewIndex !== null && previewIndex < items.length && (
        <AttachmentPreviewModal
          items={items}
          index={previewIndex}
          onIndexChange={setPreviewIndex}
          onClose={() => setPreviewIndex(null)}
          busyId={busyId}
          onDownload={(item) => void download(item)}
          onOpenInTab={(item) => void openInTab(item)}
        />
      )}
    </div>
  );
}
