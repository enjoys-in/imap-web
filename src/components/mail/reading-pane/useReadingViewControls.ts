'use client';

import { useCallback, useEffect, useState } from 'react';

const MIN_ZOOM = 0.8;
const MAX_ZOOM = 1.6;

/**
 * Per-message text zoom (resets when another message opens) and the
 * distraction-free focus mode (Esc leaves it).
 */
export function useReadingViewControls(messageKey: string | undefined) {
  const [zoomState, setZoomState] = useState<{ key: string | undefined; value: number }>({ key: undefined, value: 1 });
  const [focusMode, setFocusMode] = useState(false);
  const zoom = zoomState.key === messageKey ? zoomState.value : 1;

  const changeZoom = useCallback(
    (delta: number) => {
      setZoomState((prev) => {
        const base = prev.key === messageKey ? prev.value : 1;
        const value = Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, base + delta)) * 10) / 10;
        return { key: messageKey, value };
      });
    },
    [messageKey]
  );

  useEffect(() => {
    if (!focusMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusMode(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode]);

  return { zoom, changeZoom, focusMode, toggleFocus: () => setFocusMode((v) => !v) };
}
