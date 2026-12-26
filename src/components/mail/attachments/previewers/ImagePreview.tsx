'use client';

import React, { useState } from 'react';
import { Maximize2, RotateCw, ZoomIn, ZoomOut } from '@/components/ui/icons';
import { useImageViewer } from '../useImageViewer';

const TOOL =
  'p-2 rounded-md text-neutral-200 hover:bg-white/15 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default';

/**
 * Image from a blob URL. SVG is shown through <img> too, which never runs its
 * scripts or loads its external resources.
 */
export function ImagePreview({ url, name, onBroken }: { url: string; name: string; onBroken: () => void }) {
  const { scale, transform, zoomIn, zoomOut, rotate, reset, bindStage, stageHandlers } = useImageViewer(url);
  const [loaded, setLoaded] = useState<string | null>(null);

  return (
    <div className="relative w-full h-full flex flex-col">
      <div
        ref={bindStage}
        {...stageHandlers}
        className="flex-1 min-h-0 flex items-center justify-center overflow-hidden touch-none select-none"
        style={{ cursor: scale > 1 ? 'grab' : 'zoom-in' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- blob: URL, not optimisable */}
        <img
          src={url}
          alt={name}
          draggable={false}
          onLoad={() => setLoaded(url)}
          onError={onBroken}
          className="max-w-full max-h-full object-contain transition-transform duration-75 will-change-transform"
          style={{ transform, opacity: loaded === url ? 1 : 0 }}
        />
      </div>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1 rounded-lg bg-black/70 backdrop-blur-xs shadow-lg">
        <button type="button" onClick={zoomOut} disabled={scale <= 0.25} className={TOOL} title="Zoom out" aria-label="Zoom out">
          <ZoomOut className="w-4 h-4" />
        </button>
        <span className="w-12 text-center text-xs tabular-nums text-neutral-200">{Math.round(scale * 100)}%</span>
        <button type="button" onClick={zoomIn} disabled={scale >= 8} className={TOOL} title="Zoom in" aria-label="Zoom in">
          <ZoomIn className="w-4 h-4" />
        </button>
        <button type="button" onClick={rotate} className={TOOL} title="Rotate" aria-label="Rotate 90 degrees">
          <RotateCw className="w-4 h-4" />
        </button>
        <button type="button" onClick={reset} className={TOOL} title="Fit to screen" aria-label="Fit to screen">
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
