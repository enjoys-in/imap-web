'use client';

import React from 'react';
import type { DesignStylePreset } from '@/lib/themes';

/** A small rendering of a design style: header, rail and two mail rows. */
export function StyleMiniPreview({ style }: { style: DesignStylePreset }) {
  const { preview } = style;
  return (
    <div
      className="w-full h-20 overflow-hidden border border-black/10 dark:border-white/10 flex flex-col shadow-inner"
      style={{ backgroundColor: preview.canvasBg, borderRadius: preview.cardRadius }}
    >
      {/* Mini Header */}
      <div
        className="h-4 px-1.5 flex items-center justify-between gap-1 shrink-0"
        style={{ background: preview.headerBg }}
      >
        <div className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-white/70" />
          <span
            className="w-6 h-1.5 rounded-full"
            style={{
              backgroundColor: preview.headerDarkText ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.45)',
            }}
          />
        </div>
        <div
          className="flex-1 max-w-[44%] h-2"
          style={{
            borderRadius: preview.searchRadius,
            backgroundColor: preview.headerDarkText ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.22)',
          }}
        />
        <span
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: preview.accent }}
        />
      </div>

      {/* Mini Body */}
      <div className="flex-1 flex min-h-0">
        {/* Mini Sidebar */}
        <div
          className="w-11 p-1 flex flex-col gap-1 shrink-0 border-r border-black/10 dark:border-white/10"
          style={{ backgroundColor: preview.railBg }}
        >
          <div
            className="h-2.5 w-full flex items-center justify-center"
            style={{ backgroundColor: preview.accent, borderRadius: preview.buttonRadius }}
          >
            <span className="w-4 h-0.5 rounded-full bg-white/90" />
          </div>
          <div
            className="h-2 w-full relative flex items-center px-1"
            style={{
              backgroundColor: preview.activeStyle === 'soft' ? preview.panelBg : 'rgba(128,128,128,0.22)',
              borderRadius: preview.buttonRadius,
            }}
          >
            {(preview.activeStyle === 'pill' || preview.activeStyle === 'stripe' || preview.activeStyle === 'bar') && (
              <span
                className="w-0.5 h-1.5 rounded-full mr-0.5 shrink-0"
                style={{ backgroundColor: preview.accent }}
              />
            )}
            <span className="flex-1 h-0.5 rounded-full bg-neutral-400/70" />
          </div>
          <span className="h-1.5 w-3/4 mx-0.5 rounded-full bg-neutral-500/30" />
          <span className="h-1.5 w-2/3 mx-0.5 rounded-full bg-neutral-500/25" />
        </div>

        {/* Mini Mail Rows */}
        <div className="flex-1 p-1.5 flex flex-col gap-1 min-w-0">
          <div
            className="h-4.5 px-1.5 flex items-center gap-1 relative overflow-hidden"
            style={{
              backgroundColor:
                style.id === 'apple' ? preview.accent : preview.panelBg,
              borderRadius: preview.cardRadius,
              borderLeft:
                preview.activeStyle === 'stripe'
                  ? `2.5px solid ${preview.accent}`
                  : undefined,
            }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor: style.id === 'apple' ? 'rgba(255,255,255,0.85)' : preview.accent,
              }}
            />
            <div className="flex-1 space-y-0.5 min-w-0">
              <span
                className="block h-1 w-3/4 rounded-full"
                style={{
                  backgroundColor: style.id === 'apple' ? 'rgba(255,255,255,0.9)' : 'rgba(130,130,140,0.65)',
                }}
              />
              <span
                className="block h-1 w-1/2 rounded-full"
                style={{
                  backgroundColor: style.id === 'apple' ? 'rgba(255,255,255,0.6)' : 'rgba(130,130,140,0.35)',
                }}
              />
            </div>
          </div>

          <div
            className="h-3.5 px-1.5 flex items-center gap-1 border border-black/5 dark:border-white/5"
            style={{ borderRadius: preview.cardRadius }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-neutral-400/40 shrink-0" />
            <span className="flex-1 h-1 rounded-full bg-neutral-400/35" />
          </div>
        </div>
      </div>
    </div>
  );
}
