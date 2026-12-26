'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { strokeFromEvent } from '@/lib/shortcuts';

/** How long to wait after a plain key for an optional second key (`g` then `i`). */
const SECOND_KEY_WAIT_MS = 900;

interface CaptureOptions {
  onCapture: (binding: string) => void;
  onCancel?: () => void;
}

/**
 * Records the next key press as a binding. Plain keys wait briefly for a
 * second key so sequences can be recorded; Escape cancels. While recording,
 * key presses are swallowed so they do not trigger the shortcuts themselves.
 */
export function useShortcutCapture({ onCapture, onCancel }: CaptureOptions) {
  const [recording, setRecording] = useState(false);
  const [firstStroke, setFirstStroke] = useState<string | null>(null);
  const callbacks = useRef({ onCapture, onCancel });
  useEffect(() => {
    callbacks.current = { onCapture, onCancel };
  }, [onCapture, onCancel]);

  const start = useCallback(() => {
    setFirstStroke(null);
    setRecording(true);
  }, []);

  const cancel = useCallback(() => {
    setRecording(false);
    setFirstStroke(null);
  }, []);

  useEffect(() => {
    if (!recording) return;
    let first: string | null = null;
    let timer: number | undefined;

    const finish = (binding: string) => {
      window.clearTimeout(timer);
      setRecording(false);
      setFirstStroke(null);
      callbacks.current.onCapture(binding);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === 'Escape') {
        window.clearTimeout(timer);
        setRecording(false);
        setFirstStroke(null);
        callbacks.current.onCancel?.();
        return;
      }
      const stroke = strokeFromEvent(e);
      if (!stroke) return;
      if (first) {
        finish(`${first} ${stroke}`);
        return;
      }
      // Combos with Ctrl / Alt / Meta are never the start of a sequence.
      if (e.ctrlKey || e.altKey || e.metaKey) {
        finish(stroke);
        return;
      }
      first = stroke;
      setFirstStroke(stroke);
      timer = window.setTimeout(() => first && finish(first), SECOND_KEY_WAIT_MS);
    };

    // Capture phase on window runs before the app-wide shortcut listener.
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [recording]);

  return { recording, firstStroke, start, cancel };
}
