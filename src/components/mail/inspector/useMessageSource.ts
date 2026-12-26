'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { decodeMessageSource, getMessageSourcePreview, type MessageSourcePreview } from '@/lib/api/handlers/messageSource';
import { downloadOriginalMessage } from '@/lib/export/downloadOriginal';
import { ExportCancelledError } from '@/lib/export/collectMessages';
import { safeFileName } from '@/lib/export/download';
import { useToastStore } from '@/stores';
import type { InspectorTarget } from '@/stores/useMessageInspectorStore';

/** Only the start of the message is fetched for display (a Range request). */
export const SOURCE_PREVIEW_BYTES = 512 * 1024;

interface SourceState {
  /** Which message and attempt this state belongs to. */
  marker: string | null;
  preview: MessageSourcePreview | null;
  loading: boolean;
  error: string | null;
}

const IDLE: SourceState = { marker: null, preview: null, loading: false, error: null };

/**
 * Loads the first 512 KB of the raw message (GET /message-source with a
 * Range header) once `enabled` turns true, i.e. when the Source tab is first
 * opened, and keeps it for that message. The full original is only ever
 * streamed to disk (`onDownloadOriginal`), never into memory.
 */
export function useMessageSource(target: InspectorTarget | null, enabled: boolean) {
  const [state, setState] = useState<SourceState>(IDLE);
  const [attempt, setAttempt] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const fetched = useRef<string | null>(null);
  const marker = target ? `${target.folderId}|${target.id}#${attempt}` : null;

  useEffect(() => {
    if (!target || !enabled || !marker || fetched.current === marker) return;
    fetched.current = marker;
    const controller = new AbortController();
    let settled = false;
    setState({ marker, preview: null, loading: true, error: null });
    getMessageSourcePreview(target.folderId, target.id, SOURCE_PREVIEW_BYTES, controller.signal)
      .then((preview) => {
        settled = true;
        setState({ marker, preview, loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        settled = true;
        const message = err instanceof Error ? err.message : 'Could not load the message source.';
        setState({ marker, preview: null, loading: false, error: message });
      });
    return () => {
      if (settled) return;
      // Cancelled mid-flight (tab closed or message changed): fetch again next time.
      controller.abort();
      fetched.current = null;
    };
  }, [target, enabled, marker]);

  const current = state.marker === marker ? state : { ...IDLE, loading: enabled && Boolean(target) };
  const preview = current.preview;
  const text = useMemo(() => (preview ? decodeMessageSource(preview.bytes, preview.truncated) : null), [preview]);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  const onDownloadOriginal = useCallback(() => {
    if (!target || downloading) return;
    setDownloading(true);
    // Started synchronously from the click so the save picker keeps the gesture.
    downloadOriginalMessage(target.folderId, target.id, `${safeFileName(target.subject)}.eml`)
      .catch((err: unknown) => {
        if (err instanceof ExportCancelledError) return;
        useToastStore.getState().addToast({
          title: 'Download failed',
          description: err instanceof Error ? err.message : 'The original message could not be saved.',
          type: 'error',
        });
      })
      .finally(() => setDownloading(false));
  }, [target, downloading]);

  return {
    bytes: preview?.bytes ?? null,
    totalBytes: preview?.totalBytes ?? null,
    truncated: preview?.truncated ?? false,
    text,
    loading: current.loading,
    error: current.error,
    reload,
    downloading,
    onDownloadOriginal,
  };
}
