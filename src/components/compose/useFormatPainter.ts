'use client';

import { useCallback, useState } from 'react';
import type React from 'react';
import { useToastStore } from '@/stores/useToastStore';
import { applyMarks, captureMarks, selectionRangeIn, type CopiedMarks } from '@/lib/compose/editorCommands';
import type { RichEditor } from './useRichEditor';

/**
 * Format painter: copies the character formatting at the caret/selection,
 * then applies it to the next text the writer selects. Escape cancels.
 */
export function useFormatPainter(editor: Pick<RichEditor, 'getEditor' | 'restore' | 'sync'>) {
  const [marks, setMarks] = useState<CopiedMarks | null>(null);
  const { getEditor, restore, sync } = editor;

  const toggle = useCallback(() => {
    if (marks) {
      setMarks(null);
      return;
    }
    const el = restore();
    const copied = el ? captureMarks(el) : null;
    if (copied) setMarks(copied);
    else {
      useToastStore.getState().addToast({
        title: 'Nothing to copy',
        description: 'Click into formatted text first, then choose Format Painter.',
        type: 'info',
      });
    }
  }, [marks, restore]);

  /** On mouse/key up: paints the new selection once there is one. */
  const onSelectionDone = useCallback(() => {
    const el = getEditor();
    if (!marks || !el) return;
    const range = selectionRangeIn(el);
    if (!range || range.collapsed) return;
    applyMarks(el, marks);
    setMarks(null);
    sync();
  }, [getEditor, marks, sync]);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (marks && e.key === 'Escape') setMarks(null);
    },
    [marks]
  );

  return { active: marks !== null, toggle, onSelectionDone, onKeyDown };
}

export type FormatPainter = ReturnType<typeof useFormatPainter>;
