'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

const MARGIN = 8;

interface ComposePopoverProps {
  /** The element the panel opens under (the menu's trigger wrapper). */
  anchorRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  /** Preferred width; narrower on small screens so it always fits. */
  width: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * A dropdown panel for the compose toolbar. The compose window clips its
 * content, so the panel renders in a portal at a fixed position under its
 * trigger, kept inside the viewport (and above the trigger when there is more
 * room there). Clicking outside it or pressing Escape closes it.
 */
export function ComposePopover({ anchorRef, onClose, width, className, children }: ComposePopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({ visibility: 'hidden', top: 0, left: 0 });
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    const place = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const w = Math.min(width, vw - MARGIN * 2);
      const left = Math.max(MARGIN, Math.min(rect.left, vw - w - MARGIN));
      const below = vh - rect.bottom - MARGIN - 4;
      const above = rect.top - MARGIN - 4;
      const panelHeight = panelRef.current?.scrollHeight ?? 0;
      const openUp = panelHeight > below && above > below;
      setStyle(
        openUp
          ? { left, width: w, bottom: vh - rect.top + 4, maxHeight: above }
          : { left, width: w, top: rect.bottom + 4, maxHeight: below }
      );
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [anchorRef, width]);

  useEffect(() => {
    const onDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target) || anchorRef.current?.contains(target)) return;
      onCloseRef.current();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [anchorRef]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div ref={panelRef} style={style} className={cn('fixed z-[60] overflow-y-auto overscroll-contain', className)}>
      {children}
    </div>,
    document.body
  );
}
