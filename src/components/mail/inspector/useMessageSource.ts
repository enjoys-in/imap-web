'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { emailsApi } from '@/lib/api';
import type { InspectorTarget } from '@/stores/useMessageInspectorStore';

interface SourceState {
  /** Which message and attempt this state belongs to. */
  marker: string | null;
  bytes: Uint8Array | null;
  loading: boolean;
  error: string | null;
}

const IDLE: SourceState = { marker: null, bytes: null, loading: false, error: null };

/**
 * Loads the full raw message (GET /message-source) once `enabled` turns true,
 * i.e. when the Source tab is first opened, and keeps it for that message.
 */
export function useMessageSource(target: InspectorTarget | null, enabled: boolean) {
  const [state, setState] = useState<SourceState>(IDLE);
  const [attempt, setAttempt] = useState(0);
  const fetched = useRef<string | null>(null);
  const marker = target ? `${target.folderId}|${target.id}#${attempt}` : null;

  useEffect(() => {
    if (!target || !enabled || !marker || fetched.current === marker) return;
    fetched.current = marker;
    const controller = new AbortController();
    let settled = false;
    setState({ marker, bytes: null, loading: true, error: null });
    emailsApi
      .getMessageSource(target.folderId, target.id, controller.signal)
      .then((bytes) => {
        settled = true;
        setState({ marker, bytes, loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        settled = true;
        const message = err instanceof Error ? err.message : 'Could not load the message source.';
        setState({ marker, bytes: null, loading: false, error: message });
      });
    return () => {
      if (settled) return;
      // Cancelled mid-flight (tab closed or message changed): fetch again next time.
      controller.abort();
      fetched.current = null;
    };
  }, [target, enabled, marker]);

  const current = state.marker === marker ? state : { ...IDLE, loading: enabled && Boolean(target) };
  const text = useMemo(() => (current.bytes ? emailsApi.decodeMessageSource(current.bytes) : null), [current.bytes]);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { bytes: current.bytes, text, loading: current.loading, error: current.error, reload };
}
