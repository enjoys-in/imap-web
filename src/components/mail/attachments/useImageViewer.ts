'use client';

import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

const MIN_SCALE = 0.25;
const MAX_SCALE = 8;
const STEP = 1.25;

interface ViewState {
  key: string;
  scale: number;
  rotation: number;
  x: number;
  y: number;
}

const clamp = (value: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));

/**
 * Zoom (buttons, wheel, pinch, double-click), rotate and drag-to-pan for the
 * image preview. Everything resets when `resetKey` (the attachment) changes.
 */
export function useImageViewer(resetKey: string) {
  const initial: ViewState = { key: resetKey, scale: 1, rotation: 0, x: 0, y: 0 };
  const [stored, setStored] = useState<ViewState>(initial);
  const view = stored.key === resetKey ? stored : initial;
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; scale: number } | null>(null);

  const update = useCallback(
    (patch: (v: ViewState) => Partial<ViewState>) =>
      setStored((prev) => {
        const base = prev.key === resetKey ? prev : { key: resetKey, scale: 1, rotation: 0, x: 0, y: 0 };
        const next = { ...base, ...patch(base) };
        return next.scale <= 1 ? { ...next, x: 0, y: 0 } : next;
      }),
    [resetKey]
  );

  const zoomBy = useCallback((factor: number) => update((v) => ({ scale: clamp(v.scale * factor) })), [update]);
  const zoomIn = useCallback(() => zoomBy(STEP), [zoomBy]);
  const zoomOut = useCallback(() => zoomBy(1 / STEP), [zoomBy]);
  const rotate = useCallback(() => update((v) => ({ rotation: (v.rotation + 90) % 360 })), [update]);
  const reset = useCallback(() => update(() => ({ scale: 1, rotation: 0, x: 0, y: 0 })), [update]);
  const toggleZoom = useCallback(() => update((v) => ({ scale: v.scale > 1 ? 1 : 2 })), [update]);

  /** Callback ref for the stage: wheel must be a non-passive listener to stop the page scrolling. */
  const bindStage = useCallback(
    (node: HTMLElement | null) => {
      if (!node) return;
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1);
      };
      node.addEventListener('wheel', onWheel, { passive: false });
      return () => node.removeEventListener('wheel', onWheel);
    },
    [zoomBy]
  );

  const distance = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  const onPointerDown = (e: ReactPointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) pinch.current = { distance: distance(), scale: view.scale };
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    const last = pointers.current.get(e.pointerId);
    if (!last) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && pointers.current.size === 2) {
      const start = pinch.current;
      const now = distance();
      if (start.distance > 0) update(() => ({ scale: clamp((start.scale * now) / start.distance) }));
      return;
    }
    if (pointers.current.size === 1) {
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      update((v) => (v.scale > 1 ? { x: v.x + dx, y: v.y + dy } : {}));
    }
  };

  const onPointerUp = (e: ReactPointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  const transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale}) rotate(${view.rotation}deg)`;

  return {
    scale: view.scale,
    rotation: view.rotation,
    transform,
    zoomIn,
    zoomOut,
    rotate,
    reset,
    toggleZoom,
    bindStage,
    stageHandlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onDoubleClick: toggleZoom },
  };
}
