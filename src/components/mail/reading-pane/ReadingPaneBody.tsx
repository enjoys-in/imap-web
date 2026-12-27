'use client';

import React from 'react';
import { AlertTriangle, Mail, RefreshCw } from '@/components/ui/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { SandboxedEmailBody } from './SandboxedEmailBody';

/** Placeholder paragraphs while a message body downloads. */
export function ReadingPaneBodySkeleton() {
  return (
    <div role="status" aria-label="Loading message" className="p-6 space-y-3">
      <Skeleton className="h-3.5 w-11/12" />
      <Skeleton className="h-3.5 w-4/5" />
      <Skeleton className="h-3.5 w-2/3" />
      <Skeleton className="h-32 w-full mt-5" />
      <Skeleton className="h-3.5 w-3/4" />
      <Skeleton className="h-3.5 w-1/2" />
      <span className="sr-only">Loading message…</span>
    </div>
  );
}

interface ReadingPaneBodyProps {
  isLoading: boolean;
  hasError: boolean;
  onRetry: () => void;
  bodyHtml?: string;
  bodyText?: string;
  allowExternalImages: boolean;
  canvasLight: boolean;
  onToggleCanvas?: () => void;
  zoom?: number;
}

export function ReadingPaneBody({ isLoading, hasError, onRetry, bodyHtml, bodyText, allowExternalImages, canvasLight, onToggleCanvas, zoom = 1 }: ReadingPaneBodyProps) {
  if (isLoading) return <ReadingPaneBodySkeleton />;
  if (hasError) {
    return (
      <div role="alert" className="m-6 p-4 rounded-md border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
        <div className="flex-1 text-xs text-amber-900 dark:text-amber-200">
          <p className="font-semibold">This message couldn&rsquo;t be downloaded.</p>
          <p className="text-[0.6875rem] opacity-80">Check your connection, then try again.</p>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="h-7 px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      </div>
    );
  }
  return (
    <SandboxedEmailBody
      bodyHtml={bodyHtml || ''}
      bodyText={bodyText || ''}
      allowExternalImages={allowExternalImages}
      canvasLight={canvasLight}
      onToggleCanvas={onToggleCanvas}
      zoom={zoom}
    />
  );
}

/** Shown when nothing is selected, or the selected message no longer exists. */
export function ReadingPaneEmpty({ notFound = false }: { notFound?: boolean }) {
  return (
    <div data-ui="reading-pane" className="flex-1 flex flex-col items-center justify-center text-neutral-400 select-none bg-white dark:bg-canvas transition-colors">
      <Mail className="w-12 h-12 stroke-[1.2] text-neutral-300 dark:text-neutral-700 mb-2" />
      <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
        {notFound ? 'This message is no longer available' : 'Select an item to read'}
      </p>
      <p className="text-xs text-neutral-400 dark:text-neutral-500">
        {notFound ? 'It may have been moved or deleted.' : 'Nothing is selected'}
      </p>
    </div>
  );
}
