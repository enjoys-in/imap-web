'use client';

import React, { useState } from 'react';
import { ChevronUp, Trash2 } from '@/components/ui/icons';
import { useComposeStore, useMailStore } from '@/stores';
import { findRegisteredSpecialFolder } from '@/lib/folders';
import { cn } from '@/lib/utils';
import { ComposeAttachMenu } from './ComposeAttachMenu';
import { ComposeFollowUpToggle } from './ComposeFollowUpToggle';
import { ComposeSignatureMenu } from './ComposeSignatureMenu';
import { ComposeScheduleSendMenu } from './ComposeScheduleSendMenu';
import { ComposeSuggestTimesMenu } from './ComposeSuggestTimesMenu';
import { ComposeTemplatesMenu } from './ComposeTemplatesMenu';
import { ComposeVoiceDictationButton } from './ComposeVoiceDictationButton';

interface ComposeToolbarProps {
  onSend: () => void;
  onScheduleSend?: (scheduledTime: Date) => void;
  onSendAndArchive?: () => void;
  /** A line on the bar's right, e.g. "Loading the original message…". */
  status?: React.ReactNode;
}

const TOOLS_KEY = 'airsend_compose_tools_open';

const readToolsOpen = () => {
  try {
    return localStorage.getItem(TOOLS_KEY) === '1';
  } catch {
    return false;
  }
};

/**
 * The compose window's bottom bar: Send (with schedule send) on the left, an
 * arrow that opens the tools strip above it (attach, signature, suggest
 * times, templates, dictation, discard), the follow-up reminder on the right.
 * The writing area gets the height a top toolbar took. Whether the strip is
 * open is remembered on this device.
 */
export function ComposeToolbar({ onSend, onScheduleSend, onSendAndArchive, status }: ComposeToolbarProps) {
  const close = useComposeStore((s) => s.close);
  const draftId = useComposeStore((s) => s.draftId);
  const deleteEmail = useMailStore((s) => s.deleteEmail);
  const [toolsOpen, setToolsOpen] = useState(readToolsOpen);

  const toggleTools = () => {
    setToolsOpen((open) => {
      try {
        localStorage.setItem(TOOLS_KEY, open ? '0' : '1');
      } catch {
        // storage unavailable: just this session
      }
      return !open;
    });
  };

  const handleDiscard = () => {
    if (draftId) {
      const accountId = useMailStore.getState().selectedAccountId;
      deleteEmail(draftId, findRegisteredSpecialFolder('Drafts', accountId)?.id);
    }
    close();
  };

  return (
    <div className="shrink-0 border-t border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 select-none">
      {toolsOpen && (
        <div
          id="compose-tools"
          role="toolbar"
          aria-label="Compose tools"
          className="flex items-center gap-2 px-3 py-1.5 overflow-x-auto border-b border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900/60 animate-in fade-in slide-in-from-bottom-1 duration-150 [&_button]:whitespace-nowrap [&_button]:shrink-0"
        >
          <ComposeAttachMenu variant="button" />
          <ComposeSignatureMenu />
          <ComposeSuggestTimesMenu />
          <ComposeTemplatesMenu />
          <ComposeVoiceDictationButton />
          <button
            type="button"
            onClick={handleDiscard}
            className="ml-auto p-1.5 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 text-neutral-500 rounded transition-colors cursor-pointer"
            title="Discard draft"
            aria-label="Discard draft"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="h-11 px-3 flex items-center gap-2">
        <ComposeScheduleSendMenu
          onSend={onSend}
          onScheduleSend={onScheduleSend || (() => onSend())}
          onSendAndArchive={onSendAndArchive}
        />
        <button
          type="button"
          onClick={toggleTools}
          aria-expanded={toolsOpen}
          aria-controls="compose-tools"
          title={toolsOpen ? 'Hide tools' : 'Attach, signature, templates and more'}
          aria-label={toolsOpen ? 'Hide compose tools' : 'Show compose tools'}
          className={cn(
            'h-7 w-7 rounded border flex items-center justify-center transition-colors cursor-pointer',
            toolsOpen
              ? 'border-accent/40 bg-accent/10 text-accent-fg'
              : 'border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-hover'
          )}
        >
          <ChevronUp className={cn('w-4 h-4 transition-transform duration-150', toolsOpen && 'rotate-180')} />
        </button>
        <span role="status" className="min-w-0 flex-1 truncate text-[0.6875rem] text-neutral-500 dark:text-neutral-400">
          {status}
        </span>
        <ComposeFollowUpToggle />
      </div>
    </div>
  );
}
