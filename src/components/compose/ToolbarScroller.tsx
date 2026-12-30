'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

type ToolbarScrollerProps = React.HTMLAttributes<HTMLDivElement> & {
  /** Classes of the edge buttons' fade: the strip's own background, so the buttons sit on it. */
  fadeFrom?: { left: string; right: string };
};

const prefersLessMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * A strip of tools wider than its room (the compose toolbar), kept whole: its buttons slide sideways. With a finger
 * or a trackpad, as before; with a mouse wheel (up and down slides it); and with the arrow buttons at either edge,
 * which show only while there are more tools that way. The strip's own scrollbar stays hidden.
 */
export function ToolbarScroller({ children, className, fadeFrom, ...rest }: ToolbarScrollerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });

  const update = useCallback(() => {
    const strip = ref.current;
    if (!strip) return;
    const left = strip.scrollLeft > 1;
    const right = strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1;
    setMore((was) => (was.left === left && was.right === right ? was : { left, right }));
  }, []);

  useEffect(() => {
    const strip = ref.current;
    if (!strip) return;
    update();
    // The room changes (window, compose pane), and so do the tools (a longer font name)
    const resized = new ResizeObserver(update);
    resized.observe(strip);
    for (const child of Array.from(strip.children)) resized.observe(child);
    strip.addEventListener('scroll', update, { passive: true });
    // An up-and-down wheel slides the strip sideways, while it has somewhere to go
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || strip.scrollWidth <= strip.clientWidth) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      const atStart = strip.scrollLeft <= 0 && event.deltaY < 0;
      const atEnd = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1 && event.deltaY > 0;
      if (atStart || atEnd) return;
      event.preventDefault();
      strip.scrollLeft += event.deltaY;
    };
    strip.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      resized.disconnect();
      strip.removeEventListener('scroll', update);
      strip.removeEventListener('wheel', onWheel);
    };
  }, [update]);

  const slide = (direction: -1 | 1) => {
    const strip = ref.current;
    if (!strip) return;
    strip.scrollBy({ left: direction * Math.max(80, strip.clientWidth * 0.7), behavior: prefersLessMotion() ? 'auto' : 'smooth' });
  };

  const edge = (side: 'left' | 'right') => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={side === 'left' ? 'More tools to the left' : 'More tools to the right'}
      title={side === 'left' ? 'More tools to the left' : 'More tools to the right'}
      // Keeps the editor's selection, as the toolbar's own buttons do
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => slide(side === 'left' ? -1 : 1)}
      className={cn(
        'absolute inset-y-0 z-10 flex w-8 items-center text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white cursor-pointer',
        side === 'left' ? 'left-0 justify-start pl-1 bg-gradient-to-r' : 'right-0 justify-end pr-1 bg-gradient-to-l',
        'via-60%',
        fadeFrom?.[side] ?? 'from-neutral-100 via-neutral-100/90 dark:from-elevated dark:via-elevated/90',
        'to-transparent',
      )}
    >
      {side === 'left' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
    </button>
  );

  return (
    <div className="relative shrink-0 min-w-0">
      <div ref={ref} className={className} {...rest}>
        {children}
      </div>
      {more.left && edge('left')}
      {more.right && edge('right')}
    </div>
  );
}
