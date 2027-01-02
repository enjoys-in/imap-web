'use client';

import React, { useState } from 'react';
import { Link2, UploadCloud } from '@/components/ui/icons';
import { useComposeStore } from '@/stores';
import { useRecentAttachmentsStore } from '@/stores/useRecentAttachmentsStore';
import { PromptDialog } from '@/components/ui/PromptDialog';
import { useAttachFiles } from '@/hooks/useAttachFiles';
import { MAX_ATTACHMENT_TOTAL_BYTES } from '@/lib/attachmentLimits';
import { COMPOSE_FONT } from '@/lib/compose/composeBody';
import { useComposePreferences } from '@/lib/compose/composePreferences';
import { printDraft } from '@/lib/compose/printDraft';
import { normalizeLinkUrl } from '@/lib/compose/textFormatting';
import { autoLink } from '@/lib/compose/autoLink';
import { cn, formatFileSize } from '@/lib/utils';
import { ComposeRichToolbar } from './ComposeRichToolbar';
import { ComposeSlashMenu } from './ComposeSlashMenu';
import { useComposePaste } from './useComposePaste';
import { useFormatPainter } from './useFormatPainter';
import { useRichEditor } from './useRichEditor';
import { useSlashSnippets } from './useSlashSnippets';
import { ComposeLinkCard } from './ComposeLinkCard';

/** The compose body: formatting toolbar, rich-text editor, snippet menu and link dialog. */
export function ComposeEditor() {
  const attachFiles = useAttachFiles();
  const addRecent = useRecentAttachmentsStore((s) => s.addRecent);
  const prefs = useComposePreferences();
  const plainText = !prefs.composeInHtml;

  const editor = useRichEditor();
  const { attachEditor, getEditor, isEmpty, linkOpen, insertLink, closeLinkDialog } = editor;
  const paste = useComposePaste({ editor, forcePlain: plainText });
  const painter = useFormatPainter(editor);
  const slash = useSlashSnippets({ getEditor });

  const [isDragOver, setIsDragOver] = useState(false);
  const [canvasLight, setCanvasLight] = useState(false);
  const [spellcheckOverride, setSpellcheckOverride] = useState<boolean | null>(null);
  const spellcheck = spellcheckOverride ?? prefs.enableSpellcheckAsYouType;

  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes('Files');

  const handleDrop = (e: React.DragEvent) => {
    setIsDragOver(false);
    // Text dragged inside the editor moves as usual; only files become attachments.
    if (!e.dataTransfer.files?.length) return;
    e.preventDefault();
    attachFiles(Array.from(e.dataTransfer.files)).forEach((file) => {
      addRecent({ name: file.name, size: file.size, type: file.type });
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (slash.onKeyDown(e)) return;
    painter.onKeyDown(e);
    paste.onKeyDown(e);
    editor.onShortcut(e);
  };

  const handlePrint = () => {
    const { to, cc, subject, body } = useComposeStore.getState();
    printDraft({ to, cc, subject, body });
  };

  return (
    <div
      onDragOver={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
      className={cn(
        'flex-1 flex flex-col min-h-0 relative transition-colors',
        canvasLight ? 'bg-white text-neutral-900' : 'bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200'
      )}
    >
      <ComposeRichToolbar
        editor={editor}
        paste={paste}
        painter={painter}
        plainText={plainText}
        spellcheck={spellcheck}
        onToggleSpellcheck={() => setSpellcheckOverride(!spellcheck)}
        canvasLight={canvasLight}
        onToggleCanvas={() => setCanvasLight((v) => !v)}
        onPrint={handlePrint}
      />

      {isDragOver && (
        <div className="absolute inset-0 bg-blue-500/10 dark:bg-blue-500/20 backdrop-blur-xs border-2 border-dashed border-accent z-20 flex flex-col items-center justify-center pointer-events-none">
          <UploadCloud className="w-10 h-10 text-accent-fg animate-bounce" />
          <p className="text-sm font-semibold text-accent-fg mt-2">Drop files here to attach</p>
          <p className="text-xs text-accent-fg/80 mt-0.5">
            Up to {formatFileSize(MAX_ATTACHMENT_TOTAL_BYTES)} total per message
          </p>
        </div>
      )}

      <div className="flex-1 min-h-0 relative">
        {isEmpty && (
          <div aria-hidden className="absolute left-3 top-3 text-neutral-400 pointer-events-none text-sm">
            Type your message here, or / for snippets (/thanks, /meet, /sig)…
          </div>
        )}
        <div
          ref={attachEditor}
          role="textbox"
          aria-multiline="true"
          aria-label="Message body"
          contentEditable
          suppressContentEditableWarning
          spellCheck={spellcheck}
          onInput={(e) => {
            // A web address becomes a link once it's finished: followed by a space or a new line.
            const input = e.nativeEvent as InputEvent;
            const ended =
              input.inputType === 'insertParagraph' ||
              input.inputType === 'insertLineBreak' ||
              (input.inputType === 'insertText' && /\s/.test(input.data ?? ''));
            if (ended && !plainText) autoLink(e.currentTarget, { skipAtCaret: true });
            editor.sync();
            slash.onInput();
          }}
          onKeyDown={handleKeyDown}
          onMouseUp={painter.onSelectionDone}
          onKeyUp={painter.onSelectionDone}
          onPaste={paste.onPaste}
          onBlur={slash.close}
          style={{ fontFamily: COMPOSE_FONT.family, fontSize: COMPOSE_FONT.size }}
          className={cn(
            'absolute inset-0 overflow-y-auto p-3 focus:outline-none leading-normal break-words',
            '[&_blockquote]:my-1 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-accent-fg [&_a]:underline [&_img]:max-w-full',
            painter.active && 'cursor-copy'
          )}
        />
      </div>

      {!plainText && <ComposeLinkCard getEditor={getEditor} onChange={editor.sync} />}

      {slash.isOpen && (
        <ComposeSlashMenu
          matches={slash.matches}
          highlight={slash.highlight}
          busy={slash.busy}
          onHover={slash.setHighlight}
          onPick={(snippet) => void slash.insert(snippet)}
        />
      )}

      <PromptDialog
        open={linkOpen}
        title="Insert link"
        description="The selected text becomes the link; with nothing selected the address itself is shown."
        label="Web address or email"
        placeholder="https://… or name@domain"
        confirmText="Insert"
        icon={<Link2 className="w-5 h-5" />}
        validate={(value) => (normalizeLinkUrl(value) ? null : 'Enter an http(s) web address or an email address.')}
        onConfirm={(raw) => {
          const url = normalizeLinkUrl(raw);
          if (url) insertLink(url);
        }}
        onClose={closeLinkDialog}
      />
    </div>
  );
}
