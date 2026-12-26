'use client';

import React from 'react';
import { AlignJustify, AlignLeft, Clipboard, MoreHorizontal, MoveVertical } from '@/components/ui/icons';
import type { FormatState } from '@/lib/compose/editorCommands';
import { escapeHtml } from '@/lib/compose/htmlText';
import { ToolbarMenu, ToolbarMenuItem } from './ComposeToolbarPrimitives';
import type { ComposePaste } from './useComposePaste';
import type { RichEditor } from './useRichEditor';

/** Paste, alignment, line spacing and "More" dropdowns of the compose formatting toolbar. */

export function PasteMenu({ paste, plainOnly }: { paste: ComposePaste; plainOnly: boolean }) {
  return (
    <ToolbarMenu title="Paste" label={<Clipboard className="w-3.5 h-3.5 text-amber-500" />} width={220}>
      {(close) => (
        <>
          <ToolbarMenuItem
            label="Paste (keep formatting)"
            hint="Ctrl+V"
            disabled={plainOnly}
            onSelect={() => {
              close();
              void paste.pasteFromClipboard(false);
            }}
          />
          <ToolbarMenuItem
            label="Paste as plain text"
            hint="Ctrl+Shift+V"
            onSelect={() => {
              close();
              void paste.pasteFromClipboard(true);
            }}
          />
          <div className="my-1 border-t border-neutral-200 dark:border-neutral-700" />
          <ToolbarMenuItem
            label="Always paste as plain text"
            checked={paste.alwaysPlain}
            disabled={plainOnly}
            onSelect={paste.toggleAlwaysPlain}
          />
        </>
      )}
    </ToolbarMenu>
  );
}

const ALIGNMENTS = [
  { value: 'left', command: 'justifyLeft', label: 'Align left' },
  { value: 'center', command: 'justifyCenter', label: 'Center' },
  { value: 'right', command: 'justifyRight', label: 'Align right' },
  { value: 'justify', command: 'justifyFull', label: 'Justify' },
] as const;

export function AlignMenu({ editor, align, disabled }: { editor: RichEditor; align?: FormatState['align']; disabled?: boolean }) {
  const Icon = align === 'justify' ? AlignJustify : AlignLeft;
  return (
    <ToolbarMenu title="Alignment" label={<Icon className="w-3.5 h-3.5" />} disabled={disabled} width={150}>
      {(close) =>
        ALIGNMENTS.map((a) => (
          <ToolbarMenuItem
            key={a.value}
            label={a.label}
            checked={(align ?? 'left') === a.value}
            onSelect={() => {
              editor.run(a.command);
              close();
            }}
          />
        ))
      }
    </ToolbarMenu>
  );
}

const SPACINGS = ['1', '1.15', '1.5', '2', '2.5', '3'];

export function LineSpacingMenu({ editor, disabled }: { editor: RichEditor; disabled?: boolean }) {
  return (
    <ToolbarMenu title="Line spacing" label={<MoveVertical className="w-3.5 h-3.5" />} disabled={disabled} width={130}>
      {(close) =>
        SPACINGS.map((value) => (
          <ToolbarMenuItem
            key={value}
            label={value === '1' ? '1.0' : value}
            onSelect={() => {
              editor.setLineSpacing(value);
              close();
            }}
          />
        ))
      }
    </ToolbarMenu>
  );
}

export function MoreMenu({ editor, plainOnly }: { editor: RichEditor; plainOnly: boolean }) {
  const stamp = () =>
    new Date().toLocaleString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  return (
    <ToolbarMenu title="More options" label={<MoreHorizontal className="w-3.5 h-3.5" />} width={200}>
      {(close) => (
        <>
          <ToolbarMenuItem
            label="Insert horizontal line"
            disabled={plainOnly}
            onSelect={() => {
              editor.run('insertHorizontalRule');
              close();
            }}
          />
          <ToolbarMenuItem
            label="Insert date and time"
            onSelect={() => {
              editor.insertHtml(escapeHtml(stamp()));
              close();
            }}
          />
          <ToolbarMenuItem
            label="Remove link"
            onSelect={() => {
              editor.run('unlink');
              close();
            }}
          />
        </>
      )}
    </ToolbarMenu>
  );
}
