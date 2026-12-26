'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { emailsApi } from '@/lib/api';
import { buildHeaderReport, type HeaderReport } from '@/lib/headerInspector';
import type { InspectorTarget } from '@/stores/useMessageInspectorStore';

interface HeadersState {
  raw: string | null;
  loading: boolean;
  error: string | null;
}

const IDLE: HeadersState = { raw: null, loading: false, error: null };

/** Fetches the full header block of a message from the IMAP server and parses it. */
export function useMessageHeaders(target: InspectorTarget | null) {
  const [state, setState] = useState<HeadersState>(IDLE);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!target) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset before a new fetch
    setState({ raw: null, loading: true, error: null });
    emailsApi
      .fetchHeaders(target.folderId, target.id)
      .then((result: { headers?: string | null } | null) => {
        if (cancelled) return;
        const raw = result?.headers ?? null;
        setState(raw ? { raw, loading: false, error: null } : { raw: null, loading: false, error: 'The server returned no headers for this message.' });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : 'Could not load headers.';
        setState({ raw: null, loading: false, error: message });
      });
    return () => {
      cancelled = true;
    };
  }, [target, attempt]);

  const report: HeaderReport | null = useMemo(() => (state.raw ? buildHeaderReport(state.raw) : null), [state.raw]);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  return { ...state, report, reload };
}
