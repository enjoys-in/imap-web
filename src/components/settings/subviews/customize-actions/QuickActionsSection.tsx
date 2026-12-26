'use client';

import React from 'react';
import { MousePointerClick } from '@/components/ui/icons';
import { useGeneralSettingsStore, type QuickActionType } from '@/stores/useGeneralSettingsStore';
import { SettingsCard, SettingsChoiceGrid } from '@/components/settings/ui';
import { QUICK_ACTION_OPTIONS } from '@/components/mail/actions/mailActionCatalog';

const DEFAULT_QUICK_ACTIONS: QuickActionType[] = ['flag', 'pin', 'delete'];

/** Which buttons appear when hovering a message row; keeps the catalog order. */
export function QuickActionsSection() {
  const quickActions = useGeneralSettingsStore((s) => s.quickActions ?? DEFAULT_QUICK_ACTIONS);
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);

  const toggle = (value: QuickActionType) => {
    const next = quickActions.includes(value) ? quickActions.filter((a) => a !== value) : [...quickActions, value];
    const ordered = QUICK_ACTION_OPTIONS.map((o) => o.value).filter((v) => next.includes(v));
    updateSettings({ quickActions: ordered });
  };

  return (
    <SettingsCard
      title="Message list hover actions"
      icon={MousePointerClick}
      description="Buttons shown on a message when you point at it. Leave all unchecked to hide the bar."
    >
      <div className="space-y-4">
        <div className="max-w-xl rounded-md border border-neutral-200 dark:border-neutral-700/80 bg-neutral-50 dark:bg-surface p-3 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-8 h-8 rounded-full bg-neutral-300 dark:bg-neutral-700 shrink-0" />
            <div className="space-y-1.5 pt-0.5 min-w-0">
              <span className="block w-28 h-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
              <span className="block w-44 h-2.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
              <span className="block w-56 max-w-full h-2.5 rounded-full bg-neutral-200 dark:bg-neutral-800" />
            </div>
          </div>
          <div className="flex items-center gap-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-elevated px-1.5 py-1 shadow-md shrink-0 text-neutral-600 dark:text-neutral-300">
            {quickActions.length === 0 ? (
              <span className="text-[0.625rem] text-neutral-400 px-1">Hidden</span>
            ) : (
              QUICK_ACTION_OPTIONS.filter((o) => quickActions.includes(o.value)).map(({ value, label, icon: Icon }) => (
                <span key={value} title={label} className="p-0.5">
                  <Icon className="w-3.5 h-3.5" />
                </span>
              ))
            )}
          </div>
        </div>

        <SettingsChoiceGrid options={QUICK_ACTION_OPTIONS} value={quickActions} onSelect={toggle} columns={3} />
      </div>
    </SettingsCard>
  );
}
