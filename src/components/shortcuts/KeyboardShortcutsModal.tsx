'use client';

import React from 'react';
import Link from 'next/link';
import { Keyboard, Settings2, X } from '@/components/ui/icons';
import { FIXED_SHORTCUTS, SHORTCUT_ACTIONS, SHORTCUT_GROUPS, getShortcutPreset } from '@/lib/shortcuts';
import { useShortcutBindings } from '@/hooks/useShortcutBindings';
import { useShortcutStore } from '@/stores/useShortcutStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { ShortcutKeyList } from './ShortcutKeys';

const SETTINGS_HREF = '/settings/general/accessibility';

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

function ShortcutRow({ label, bindings }: { label: string; bindings: readonly string[] }) {
  return (
    <div className="p-2.5 rounded-xl border border-neutral-100 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 flex items-center justify-between gap-3 text-xs">
      <span className="text-neutral-700 dark:text-neutral-300 font-medium">{label}</span>
      <ShortcutKeyList bindings={bindings} />
    </div>
  );
}

/** Cheatsheet of the shortcuts currently in effect (preset + custom bindings). */
export function KeyboardShortcutsModal({ open, onClose }: KeyboardShortcutsModalProps) {
  const bindings = useShortcutBindings();
  const preset = useShortcutStore((s) => s.preset);
  const customCount = useShortcutStore((s) => Object.keys(s.overrides).length);
  const enabled = useGeneralSettingsStore((s) => s.keyboardShortcuts !== false);
  if (!open) return null;

  const helpKeys = bindings['show-help'];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
      className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-canvas rounded-2xl shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-accent/10 dark:bg-accent/20 border border-accent/40 dark:border-accent/40 flex items-center justify-center text-accent-fg dark:text-accent-fg shrink-0">
              <Keyboard className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 id="shortcuts-title" className="text-sm font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                <span>Keyboard Shortcuts</span>
                <span className="text-[0.625rem] px-1.5 py-0.5 rounded-full bg-accent/10 dark:bg-accent/20 text-accent-fg dark:text-accent-fg font-semibold">
                  {getShortcutPreset(preset).label}
                  {customCount > 0 && ` · ${customCount} custom`}
                </span>
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {enabled ? 'Speed up your email triage without touching your mouse' : 'Shortcuts are turned off in Accessibility settings'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Link
              href={SETTINGS_HREF}
              onClick={onClose}
              className="h-7 px-2 rounded-lg text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-hover flex items-center gap-1.5"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Customize</span>
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-7 h-7 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-hover transition-colors flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          {SHORTCUT_GROUPS.map((group) => {
            const actions = SHORTCUT_ACTIONS.filter((a) => a.group === group.id && bindings[a.id].length > 0);
            if (actions.length === 0) return null;
            return (
              <section key={group.id} className="space-y-2.5">
                <h4 className="text-[0.6875rem] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">{group.label}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {actions.map((action) => (
                    <ShortcutRow key={action.id} label={action.label} bindings={bindings[action.id]} />
                  ))}
                </div>
              </section>
            );
          })}
          <section className="space-y-2.5">
            <h4 className="text-[0.6875rem] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">Always on</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FIXED_SHORTCUTS.map((s) => (
                <ShortcutRow key={s.label} label={s.label} bindings={[s.binding]} />
              ))}
            </div>
          </section>
        </div>

        <div className="p-3 bg-neutral-50 dark:bg-neutral-900 border-t border-neutral-100 dark:border-neutral-800 text-[0.6875rem] text-neutral-500 dark:text-neutral-400 flex items-center justify-center gap-1.5">
          {helpKeys.length > 0 ? (
            <>
              <span>Press</span>
              <ShortcutKeyList bindings={helpKeys} />
              <span>anywhere in the app to toggle this cheatsheet.</span>
            </>
          ) : (
            <span>Bind a key to “Show keyboard shortcuts” in Settings to open this cheatsheet from anywhere.</span>
          )}
        </div>
      </div>
    </div>
  );
}
