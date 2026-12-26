'use client';

import React, { useState } from 'react';
import { Baseline, Highlighter } from '@/components/ui/icons';
import { ToolbarButton, ToolbarMenu } from './ComposeToolbarPrimitives';

const FONT_COLORS = [
  '#000000', '#434343', '#666666', '#999999', '#c00000', '#e81123', '#f7630c', '#ffb900',
  '#107c10', '#00b294', '#0078d4', '#002050', '#5c2d91', '#b4009e', '#8e562e', '#ffffff',
];
const HIGHLIGHTS = ['#fff100', '#bad80a', '#00b7c3', '#ff8c00', '#e3008c', '#b4a7d6', '#9fc5e8', '#d9d9d9'];

interface ComposeColorButtonProps {
  kind: 'font' | 'highlight';
  onApply: (color: string) => void;
  disabled?: boolean;
}

/** Split button: applies the last colour picked; the arrow opens the palette. */
export function ComposeColorButton({ kind, onApply, disabled }: ComposeColorButtonProps) {
  const isFont = kind === 'font';
  const [current, setCurrent] = useState(isFont ? '#e81123' : '#fff100');
  const Icon = isFont ? Baseline : Highlighter;
  const name = isFont ? 'Font color' : 'Highlight';
  const palette = isFont ? FONT_COLORS : HIGHLIGHTS;

  const pick = (color: string) => {
    if (color !== 'transparent') setCurrent(color);
    onApply(color);
  };

  return (
    <div className="flex items-center shrink-0">
      <ToolbarButton title={`${name} (${current})`} onClick={() => onApply(current)} disabled={disabled}>
        <span className="flex flex-col items-center">
          <Icon className="w-3.5 h-3.5" />
          <span className="w-3 h-0.5 rounded-full" style={{ backgroundColor: current }} />
        </span>
      </ToolbarButton>
      <ToolbarMenu title={`${name} colors`} label={null} disabled={disabled} width={isFont ? 176 : 152}>
        {(close) => (
          <div className="px-2 py-1 space-y-2">
            <div className="grid grid-cols-8 gap-1">
              {palette.map((color) => (
                <button
                  key={color}
                  type="button"
                  title={color}
                  aria-label={`${name} ${color}`}
                  onClick={() => {
                    pick(color);
                    close();
                  }}
                  className="w-4 h-4 rounded-sm border border-neutral-300 dark:border-neutral-600 cursor-pointer hover:scale-110 transition-transform"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            {!isFont && (
              <button
                type="button"
                onClick={() => {
                  pick('transparent');
                  close();
                }}
                className="w-full text-left px-1 py-1 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                No highlight
              </button>
            )}
          </div>
        )}
      </ToolbarMenu>
    </div>
  );
}
