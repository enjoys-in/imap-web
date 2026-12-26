'use client';

import { useCallback, useRef, useState } from 'react';
import type React from 'react';

/** How far (px) a row must travel before releasing triggers the action. */
export const SWIPE_TRIGGER_PX = 80;
const MAX_TRAVEL_PX = 140;
/** Movement needed before we decide the gesture is a horizontal swipe. */
const LOCK_PX = 10;

interface SwipeOptions {
  /** Disable when neither direction has an action. */
  enabled: boolean;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
}

/**
 * Touch / pen swipe on a list row. Mouse drags are left alone (rows are
 * draggable onto folders), and vertical movement keeps scrolling the list.
 */
export function useSwipeAction({ enabled, onSwipeLeft, onSwipeRight }: SwipeOptions) {
  const [offset, setOffset] = useState(0);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const locked = useRef<'x' | 'y' | null>(null);
  const suppressClick = useRef(false);

  const reset = useCallback(() => {
    start.current = null;
    locked.current = null;
    setOffset(0);
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!enabled || e.pointerType === 'mouse') return;
      start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      locked.current = null;
    },
    [enabled]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const s = start.current;
      if (!s || s.id !== e.pointerId) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (!locked.current) {
        if (Math.abs(dx) < LOCK_PX && Math.abs(dy) < LOCK_PX) return;
        locked.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (locked.current === 'x') (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
      }
      if (locked.current !== 'x') return;
      const allowed = (dx > 0 && onSwipeRight) || (dx < 0 && onSwipeLeft);
      setOffset(allowed ? Math.max(-MAX_TRAVEL_PX, Math.min(MAX_TRAVEL_PX, dx)) : 0);
    },
    [onSwipeLeft, onSwipeRight]
  );

  const onPointerUp = useCallback(() => {
    if (locked.current === 'x') {
      suppressClick.current = true;
      if (offset >= SWIPE_TRIGGER_PX) onSwipeRight?.();
      else if (offset <= -SWIPE_TRIGGER_PX) onSwipeLeft?.();
    }
    reset();
  }, [offset, onSwipeLeft, onSwipeRight, reset]);

  /** Swallows the click that follows a swipe so the row isn't also opened. */
  const onClickCapture = useCallback((e: React.MouseEvent) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      e.stopPropagation();
      e.preventDefault();
    }
  }, []);

  return {
    offset,
    direction: offset > 0 ? ('right' as const) : offset < 0 ? ('left' as const) : null,
    armed: Math.abs(offset) >= SWIPE_TRIGGER_PX,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: reset, onClickCapture },
  };
}
