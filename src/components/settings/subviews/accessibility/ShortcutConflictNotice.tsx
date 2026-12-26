'use client';

import React from 'react';
import { ArrowLeftRight, TriangleAlert } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS } from '@/components/settings/ui';
import { ShortcutKeys } from '@/components/shortcuts/ShortcutKeys';
import { getShortcutAction, type ConflictResolution } from '@/lib/shortcuts';
import type { PendingAssignment } from '@/hooks/settings/useShortcutSettings';

interface ShortcutConflictNoticeProps {
  pending: PendingAssignment;
  /** The action has keys of its own to hand over. */
  canSwap: boolean;
  onResolve: (resolution: ConflictResolution) => void;
  onCancel: () => void;
}

/** Shown under a row when the keys just recorded are already used elsewhere. */
export function ShortcutConflictNotice({ pending, canSwap, onResolve, onCancel }: ShortcutConflictNoticeProps) {
  const { assignment, conflicts } = pending;
  const owners = [...new Set(conflicts.map((c) => getShortcutAction(c.actionId).label))];
  const hasPrefix = conflicts.some((c) => c.kind === 'prefix');

  return (
    <div
      role="alert"
      className="mt-2 p-2.5 rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-[0.6875rem] text-amber-900 dark:text-amber-200 space-y-2"
    >
      <p className="flex flex-wrap items-center gap-1.5">
        <TriangleAlert className="w-3.5 h-3.5 shrink-0" />
        <ShortcutKeys binding={assignment.binding} />
        <span>
          {hasPrefix ? 'overlaps with' : 'is already used by'} <strong>{owners.join(', ')}</strong>.
        </span>
      </p>
      {hasPrefix && (
        <p className="text-amber-800/80 dark:text-amber-300/80">
          A single key and a sequence that starts with it cannot both work, so one has to go.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {canSwap && assignment.mode === 'replace' && (
          <button type="button" className={SETTINGS_BUTTON_CLASS} onClick={() => onResolve('swap')}>
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>Swap keys</span>
          </button>
        )}
        <button type="button" className={SETTINGS_BUTTON_CLASS} onClick={() => onResolve('clear')}>
          <span>Use here, remove from {owners.length === 1 ? owners[0] : 'others'}</span>
        </button>
        <button type="button" className={SETTINGS_BUTTON_CLASS} onClick={onCancel}>
          <span>Cancel</span>
        </button>
      </div>
    </div>
  );
}
