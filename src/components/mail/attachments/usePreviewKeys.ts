'use client';

import { useEffect, useRef } from 'react';

interface PreviewKeyHandlers {
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

/** Elements that use the arrow keys themselves (seeking, caret movement). */
function ownsArrows(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT', 'VIDEO', 'AUDIO'].includes(target.tagName);
}

/**
 * ←/→ move between attachments and Esc closes, while the preview is open.
 * Listens in the capture phase and stops every key there, so the app's
 * global shortcuts (next/previous message, delete…) don't act behind it.
 */
export function usePreviewKeys(open: boolean, handlers: PreviewKeyHandlers): void {
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      // The viewer is modal: no key reaches the app's shortcuts (Delete, reply…) behind it.
      // Default actions (Tab, Enter on buttons, media keys) still happen.
      e.stopPropagation();
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      let handled = true;
      if (e.key === 'Escape') latest.current.onClose();
      else if (e.key === 'ArrowLeft' && !ownsArrows(e.target)) latest.current.onPrev();
      else if (e.key === 'ArrowRight' && !ownsArrows(e.target)) latest.current.onNext();
      else handled = false;
      if (handled) e.preventDefault();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);
}
