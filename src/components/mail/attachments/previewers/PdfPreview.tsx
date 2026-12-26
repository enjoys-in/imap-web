'use client';

import React from 'react';
import { Download, ExternalLink, FileText } from '@/components/ui/icons';
import { PREVIEW_BUTTON } from './PreviewStatus';

interface PdfPreviewProps {
  url: string;
  name: string;
  onOpenInTab: () => void;
  onDownload: () => void;
}

/**
 * The browser's own PDF viewer in a frame.
 *
 * Why no `sandbox` attribute: Chromium treats its PDF viewer as a plugin and
 * blocks it in every sandboxed frame, whatever flags are set (crbug 413851),
 * so a sandboxed frame shows "blocked" instead of the document. Safety comes
 * from the blob instead: its type is fixed to application/pdf, so the frame
 * can only ever host the browser's PDF viewer (whose PDF JavaScript runs in
 * the viewer's own isolate, not on our page) and never HTML.
 * Browsers without a built-in viewer (most phones) get Open in new tab.
 */
export function PdfPreview({ url, name, onOpenInTab, onDownload }: PdfPreviewProps) {
  const hasViewer = typeof navigator === 'undefined' || navigator.pdfViewerEnabled !== false;

  if (!hasViewer) {
    return (
      <div className="flex flex-col items-center gap-3 text-center text-sm text-neutral-200">
        <FileText className="w-10 h-10 text-red-400" />
        <p>This browser can&apos;t show PDFs inside the page.</p>
        <div className="flex gap-2">
          <button type="button" onClick={onOpenInTab} className={PREVIEW_BUTTON}>
            <ExternalLink className="w-3.5 h-3.5" /> Open in new tab
          </button>
          <button type="button" onClick={onDownload} className={PREVIEW_BUTTON}>
            <Download className="w-3.5 h-3.5" /> Download
          </button>
        </div>
      </div>
    );
  }

  return (
    <iframe
      src={url}
      title={name}
      referrerPolicy="no-referrer"
      className="w-full h-full bg-white border-0 rounded-sm"
    />
  );
}
