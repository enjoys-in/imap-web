'use client';

import React from 'react';
import {
  Undo2,
  Paintbrush,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Eraser,
  Quote,
  List,
  ListOrdered,
  Outdent,
  Indent,
  SpellCheck,
  Subscript,
  Superscript,
  Link2,
  Sun,
  Printer,
} from '@/components/ui/icons';
import type { EditorCommand, ToggleCommand } from '@/lib/compose/editorCommands';
import { ComposeAttachMenu } from './ComposeAttachMenu';
import { ComposeSignatureMenu } from './ComposeSignatureMenu';
import { ComposeEmojiMenu } from './ComposeEmojiMenu';
import { ComposeColorButton } from './ComposeColorButton';
import { AlignMenu, LineSpacingMenu, MoreMenu, PasteMenu } from './ComposeToolbarMenus';
import { ToolbarButton, ToolbarDivider } from './ComposeToolbarPrimitives';
import type { ComposePaste } from './useComposePaste';
import type { FormatPainter } from './useFormatPainter';
import type { RichEditor } from './useRichEditor';
import { ThemedSelect } from '@/components/ui/ThemedSelect';
import { ToolbarScroller } from './ToolbarScroller';

const FONTS = ['Segoe UI', 'Calibri', 'Aptos', 'Arial', 'Georgia', 'Tahoma', 'Times New Roman', 'Verdana', 'Courier New'];
const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36];

type IconType = typeof Bold;
const INLINE: { command: ToggleCommand; title: string; Icon: IconType }[] = [
  { command: 'bold', title: 'Bold (Ctrl+B)', Icon: Bold },
  { command: 'italic', title: 'Italic (Ctrl+I)', Icon: Italic },
  { command: 'underline', title: 'Underline (Ctrl+U)', Icon: Underline },
  { command: 'strikeThrough', title: 'Strikethrough', Icon: Strikethrough },
];
const SCRIPTS: { command: ToggleCommand; title: string; Icon: IconType }[] = [
  { command: 'subscript', title: 'Subscript', Icon: Subscript },
  { command: 'superscript', title: 'Superscript', Icon: Superscript },
];

interface ComposeRichToolbarProps {
  editor: RichEditor;
  paste: ComposePaste;
  painter: FormatPainter;
  /** The account writes plain text: character formatting would be lost, so it is disabled. */
  plainText: boolean;
  spellcheck: boolean;
  onToggleSpellcheck: () => void;
  canvasLight: boolean;
  onToggleCanvas: () => void;
  onPrint: () => void;
}

const selectClass =
  'h-6 px-1 text-[0.6875rem] rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-surface text-neutral-800 dark:text-neutral-200 font-medium shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';

export function ComposeRichToolbar({
  editor,
  paste,
  painter,
  plainText,
  spellcheck,
  onToggleSpellcheck,
  canvasLight,
  onToggleCanvas,
  onPrint,
}: ComposeRichToolbarProps) {
  const { format, run } = editor;
  const on = (command: ToggleCommand) => Boolean(format?.toggles[command]);
  const plainHint = plainText ? ' — off: this account sends plain text' : '';
  const fontName = format?.fontName || 'Segoe UI';
  const fontSize = format?.fontSizePt ?? 11;
  const fonts = FONTS.some((f) => f.toLowerCase() === fontName.toLowerCase()) ? FONTS : [fontName, ...FONTS];
  const sizes = SIZES.includes(fontSize) ? SIZES : [...SIZES, fontSize].sort((a, b) => a - b);
  const btn = (command: EditorCommand, title: string, Icon: IconType, opts: { active?: boolean; disabled?: boolean; iconClass?: string } = {}) => (
    <ToolbarButton key={command} title={title + (opts.disabled ? plainHint : '')} active={opts.active} disabled={opts.disabled} onClick={() => run(command)}>
      <Icon className={`w-3.5 h-3.5 ${opts.iconClass ?? ''}`} />
    </ToolbarButton>
  );

  return (
    // Wider than the compose pane: the tools slide sideways (wheel, the edge arrows, a finger), the strip stays whole
    <ToolbarScroller
      role="toolbar"
      aria-label="Formatting"
      className="h-9 border-b border-neutral-200 dark:border-neutral-800 px-2 flex items-center gap-0.5 select-none bg-neutral-100/90 dark:bg-elevated text-xs overflow-x-auto scrollbar-none shrink-0 transition-colors"
    >
      {btn('undo', 'Undo (Ctrl+Z)', Undo2)}
      {btn('redo', 'Redo (Ctrl+Y)', Undo2, { iconClass: '-scale-x-100' })}
      <PasteMenu paste={paste} plainOnly={plainText} />
      <ToolbarButton
        title={(painter.active ? 'Format Painter: select text to apply (Esc cancels)' : 'Format Painter') + (plainText ? plainHint : '')}
        active={painter.active}
        disabled={plainText}
        onClick={painter.toggle}
      >
        <Paintbrush className="w-3.5 h-3.5 text-amber-500" />
      </ToolbarButton>

      <ToolbarDivider />

      <ThemedSelect
        aria-label="Font"
        title={`Font${plainHint}`}
        value={fonts.find((f) => f.toLowerCase() === fontName.toLowerCase()) ?? fontName}
        options={fonts.map((f) => ({ value: f, label: <span style={{ fontFamily: f }}>{f}</span> }))}
        disabled={plainText}
        keepFocus
        onChange={(f) => run('fontName', f)}
        className={`${selectClass} max-w-[110px]`}
      />
      <ThemedSelect
        aria-label="Font size"
        title={`Font size (pt)${plainHint}`}
        value={fontSize}
        options={sizes.map((s) => ({ value: s, label: s }))}
        disabled={plainText}
        keepFocus
        onChange={(s) => run('fontSize', String(s))}
        className={`${selectClass} ml-0.5`}
      />

      {INLINE.map(({ command, title, Icon }) => btn(command, title, Icon, { active: on(command), disabled: plainText }))}
      <ComposeColorButton kind="highlight" disabled={plainText} onApply={(color) => run('hiliteColor', color)} />
      <ComposeColorButton kind="font" disabled={plainText} onApply={(color) => run('foreColor', color)} />
      {btn('removeFormat', 'Clear formatting', Eraser, { disabled: plainText })}

      <ToolbarDivider />

      {btn('quote', 'Quote', Quote)}
      {btn('insertUnorderedList', 'Bulleted list', List, { active: on('insertUnorderedList'), iconClass: 'text-accent-fg' })}
      {btn('insertOrderedList', 'Numbered list', ListOrdered, { active: on('insertOrderedList'), iconClass: 'text-accent-fg' })}
      {btn('outdent', 'Decrease indent', Outdent)}
      {btn('indent', 'Increase indent', Indent)}
      <AlignMenu editor={editor} align={format?.align} disabled={plainText} />
      <LineSpacingMenu editor={editor} disabled={plainText} />
      {SCRIPTS.map(({ command, title, Icon }) => btn(command, title, Icon, { active: on(command), disabled: plainText, iconClass: 'text-accent-fg' }))}
      <ToolbarButton title={spellcheck ? 'Spell check as you type: on' : 'Spell check as you type: off'} active={spellcheck} onClick={onToggleSpellcheck}>
        <SpellCheck className="w-3.5 h-3.5" />
      </ToolbarButton>

      <ToolbarDivider />

      <ComposeAttachMenu variant="icon" />
      <ToolbarButton title="Insert link (Ctrl+K)" onClick={editor.openLinkDialog}>
        <Link2 className="w-3.5 h-3.5" />
      </ToolbarButton>
      <ComposeSignatureMenu />
      <ComposeEmojiMenu onSelect={editor.insertText} />

      <ToolbarDivider />

      <ToolbarButton title="Toggle light/dark canvas background" active={canvasLight} onClick={onToggleCanvas}>
        <Sun className="w-3.5 h-3.5" />
      </ToolbarButton>
      <ToolbarButton title="Print draft" onClick={onPrint}>
        <Printer className="w-3.5 h-3.5" />
      </ToolbarButton>
      <MoreMenu editor={editor} plainOnly={plainText} />
    </ToolbarScroller>
  );
}
