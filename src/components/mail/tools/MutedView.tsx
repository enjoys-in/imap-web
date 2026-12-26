'use client';

import React from 'react';
import { BellOff, BellRing } from '@/components/ui/icons';
import { formatDistanceToNow } from 'date-fns';
import { useMutedThreadsStore } from '@/stores/useMutedThreadsStore';
import { ToolsEmptyState, ToolsRow, TOOL_BUTTON } from './ToolsPrimitives';

/** Muted conversations; new replies to them are archived silently. */
export function MutedView() {
  const threads = useMutedThreadsStore((s) => s.threads);
  const unmute = useMutedThreadsStore((s) => s.unmute);

  if (threads.length === 0) {
    return (
      <ToolsEmptyState
        icon={BellOff}
        title="No muted conversations"
        hint="Right-click a message and choose Mute conversation to stop a noisy thread from reaching your inbox."
      />
    );
  }

  return (
    <div className="space-y-2">
      {threads.map((thread) => (
        <ToolsRow
          key={thread.id}
          title={thread.subject}
          meta={<span>Muted {formatDistanceToNow(new Date(thread.mutedAt), { addSuffix: true })}</span>}
          actions={
            <button type="button" className={TOOL_BUTTON} onClick={() => unmute(thread.id)}>
              <BellRing className="w-3.5 h-3.5" />
              <span>Unmute</span>
            </button>
          }
        />
      ))}
    </div>
  );
}
