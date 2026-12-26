'use client';

import { useCallback, useEffect, useState } from 'react';
import { loadAttachmentBlob } from '@/lib/attachments/attachmentBlobs';
import type { AttachmentRef } from '@/lib/attachments/attachmentRequest';

export type AttachmentBlobStatus = 'idle' | 'loading' | 'ready' | 'error';

interface LoadedState {
  key: string;
  blob: Blob | null;
  /** Object URL of `blob` re-typed to the whitelisted preview type. */
  url: string | null;
  received: number;
  error: string | null;
}

const EMPTY: LoadedState = { key: '', blob: null, url: null, received: 0, error: null };

export interface AttachmentBlob {
  status: AttachmentBlobStatus;
  blob: Blob | null;
  url: string | null;
  received: number;
  error: string | null;
  retry: () => void;
}

/**
 * Downloads one part while `enabled` (via the shared in-memory store and the
 * offline cache), reports streamed bytes, and exposes an object URL whose
 * type is `blobType`. The URL is revoked when the part, type or component goes.
 */
export function useAttachmentBlob(ref: AttachmentRef | null, enabled: boolean, blobType: string): AttachmentBlob {
  const folder = ref?.folder ?? '';
  const uid = ref?.uid ?? '';
  const part = ref?.part ?? '';
  const active = Boolean(ref) && enabled;
  const [attempt, setAttempt] = useState(0);
  const key = `${folder}|${uid}|${part}|${blobType}|${attempt}`;
  const [state, setState] = useState<LoadedState>(EMPTY);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    let url: string | null = null;
    loadAttachmentBlob(
      { folder, uid, part },
      {
        signal: controller.signal,
        onProgress: (received) => setState({ key, blob: null, url: null, received, error: null }),
      }
    )
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blobType ? new Blob([blob], { type: blobType }) : blob);
        setState({ key, blob, url, received: blob.size, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const message = err instanceof Error ? err.message : 'Could not load the attachment';
        setState({ key, blob: null, url: null, received: 0, error: message });
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [active, folder, uid, part, blobType, key]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const current = active && state.key === key ? state : EMPTY;
  const status: AttachmentBlobStatus = !active
    ? 'idle'
    : current.error
      ? 'error'
      : current.url
        ? 'ready'
        : 'loading';
  return { status, blob: current.blob, url: current.url, received: current.received, error: current.error, retry };
}
