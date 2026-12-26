'use client';

import React from 'react';
import { Pencil, Plus, RotateCcw, TriangleAlert, X } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SettingsField } from '@/components/settings/ui';
import { ShortcutKeys } from '@/components/shortcuts/ShortcutKeys';
import { bindingLabel, getShortcutAction, isReservedBinding, type ShortcutActionDef, type ShortcutConflict } from '@/lib/shortcuts';
import { cn } from '@/lib/utils';

export type RecordMode = 'replace' | 'add';

interface ShortcutBindingRowProps {
  action: ShortcutActionDef;
  bindings: readonly string[];
  isCustom: boolean;
  conflicts?: readonly ShortcutConflict[];
  /** Set while this row is recording keys. */
  recording: { mode: RecordMode; firstStroke: string | null } | null;
  onRecord: (mode: RecordMode) => void;
  onCancelRecord: () => void;
  onRemove: (binding: string) => void;
  onReset: () => void;
  /** Conflict prompt for keys just recorded on this row. */
  children?: React.ReactNode;
}

const ICON_BUTTON =
  'w-4 h-4 rounded flex items-center justify-center text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer';

function rowDescription(isCustom: boolean, conflicts: readonly ShortcutConflict[] | undefined, bindings: readonly string[]) {
  if (conflicts && conflicts.length > 0) {
    const owners = [...new Set(conflicts.map((c) => getShortcutAction(c.actionId).label))].join(', ');
    return (
      <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
        <TriangleAlert className="w-3 h-3" />
        Clashes with {owners}
      </span>
    );
  }
  const reserved = bindings.find(isReservedBinding);
  if (reserved) return `${bindingLabel(reserved)} is usually kept by the browser and may never reach AirSend.`;
  return isCustom ? 'Custom' : undefined;
}

/** One action: its current keys, plus Change / Add / Reset. */
export function ShortcutBindingRow({
  action,
  bindings,
  isCustom,
  conflicts,
  recording,
  onRecord,
  onCancelRecord,
  onRemove,
  onReset,
  children,
}: ShortcutBindingRowProps) {
  return (
    <div>
      <SettingsField label={action.label} description={rowDescription(isCustom, conflicts, bindings)}>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {recording ? (
            <span
              aria-live="polite"
              className="h-8 px-3 rounded-md border border-accent bg-accent/10 text-[0.6875rem] text-accent-fg flex items-center gap-2"
            >
              {recording.firstStroke ? (
                <>
                  <ShortcutKeys binding={recording.firstStroke} />
                  <span>then… (optional)</span>
                </>
              ) : (
                <span>Press a key or combo… Esc to cancel</span>
              )}
              <button type="button" onClick={onCancelRecord} aria-label="Cancel recording" className={ICON_BUTTON}>
                <X className="w-3 h-3" />
              </button>
            </span>
          ) : (
            <>
              {bindings.length === 0 && <span className="text-[0.6875rem] italic text-neutral-400">Not set</span>}
              {bindings.map((binding) => (
                <span
                  key={binding}
                  className={cn(
                    'inline-flex items-center gap-1 pl-1 pr-0.5 py-0.5 rounded-md border',
                    conflicts && conflicts.length > 0 ? 'border-amber-300 dark:border-amber-800' : 'border-transparent'
                  )}
                >
                  <ShortcutKeys binding={binding} />
                  <button
                    type="button"
                    onClick={() => onRemove(binding)}
                    aria-label={`Remove ${bindingLabel(binding)} from ${action.label}`}
                    className={ICON_BUTTON}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </>
          )}
          <div className="flex items-center gap-1">
            <button type="button" className={SETTINGS_BUTTON_CLASS} onClick={() => onRecord('replace')} disabled={!!recording}>
              <Pencil className="w-3.5 h-3.5" />
              <span>Change</span>
            </button>
            <button
              type="button"
              className={SETTINGS_BUTTON_CLASS}
              onClick={() => onRecord('add')}
              disabled={!!recording}
              aria-label={`Add another key for ${action.label}`}
              title="Add another key"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            {isCustom && (
              <button
                type="button"
                className={SETTINGS_BUTTON_CLASS}
                onClick={onReset}
                aria-label={`Reset ${action.label} to the preset`}
                title="Reset to preset"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </SettingsField>
      {children}
    </div>
  );
}
