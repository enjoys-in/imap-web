'use client';

import { useCallback, useState } from 'react';
import { useToastStore } from '@/stores/useToastStore';
import { downloadAttachmentFile, openAttachmentInTab } from '@/lib/attachments/attachmentActions';
import { previewBlobType } from '@/lib/attachments/attachmentKind';
import type { AttachmentItem } from '@/lib/attachments/attachmentItem';

/** Download and "Open in new tab" for attachment cards and the preview, with toasts. */
export function useAttachmentActions() {
  const [busyId, setBusyId] = useState<string | null>(null);
  const addToast = useToastStore((s) => s.addToast);

  const unavailable = useCallback(
    (name: string) =>
      addToast({
        title: 'Attachment not available yet',
        description: `${name} can be downloaded once the message has finished syncing.`,
        type: 'info',
      }),
    [addToast]
  );

  const download = useCallback(
    async ({ attachment, ref }: AttachmentItem) => {
      if (!ref) return unavailable(attachment.fileName);
      setBusyId(attachment.id);
      try {
        await downloadAttachmentFile(ref, attachment.fileName);
      } catch {
        addToast({ title: 'Download failed', description: `Could not download ${attachment.fileName}.`, type: 'error' });
      } finally {
        setBusyId((id) => (id === attachment.id ? null : id));
      }
    },
    [addToast, unavailable]
  );

  const openInTab = useCallback(
    async ({ attachment, ref, info }: AttachmentItem) => {
      if (!ref) return unavailable(attachment.fileName);
      if (!info.openInTab) return;
      try {
        await openAttachmentInTab(ref, previewBlobType(info));
      } catch (err) {
        const blocked = err instanceof Error && /blocked/i.test(err.message);
        addToast({
          title: blocked ? 'New tab blocked' : 'Could not open attachment',
          description: blocked ? 'Allow pop-ups for this site, or use Download.' : `Could not load ${attachment.fileName}.`,
          type: 'error',
        });
      }
    },
    [addToast, unavailable]
  );

  return { busyId, download, openInTab };
}
