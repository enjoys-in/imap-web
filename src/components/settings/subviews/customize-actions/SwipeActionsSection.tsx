'use client';

import React from 'react';
import { ArrowLeft, ArrowRight, Hand } from '@/components/ui/icons';
import { useGeneralSettingsStore, type SwipeActionType } from '@/stores/useGeneralSettingsStore';
import { SettingsCard, SettingsChoiceGrid } from '@/components/settings/ui';
import { SWIPE_ACTION_OPTIONS, getSwipeActionMeta } from '@/components/mail/actions/mailActionCatalog';
import { cn } from '@/lib/utils';

function SwipePreview({ direction, action }: { direction: 'left' | 'right'; action: SwipeActionType }) {
  const meta = getSwipeActionMeta(action);
  const Icon = meta.icon;
  const Arrow = direction === 'right' ? ArrowRight : ArrowLeft;
  return (
    <div className="relative h-11 max-w-sm rounded-md overflow-hidden border border-neutral-200 dark:border-neutral-700">
      <div
        className={cn('absolute inset-0 flex items-center gap-2 px-3 text-white text-xs font-semibold', direction === 'left' && 'justify-end')}
        style={{ backgroundColor: meta.color }}
      >
        <Icon className="w-4 h-4" />
        <span>{meta.label}</span>
      </div>
      <div
        className={cn(
          'absolute inset-y-0 w-2/3 bg-white dark:bg-[#202020] flex items-center gap-2 px-3 shadow-md',
          direction === 'right' ? 'right-0' : 'left-0'
        )}
      >
        <span className="w-6 h-6 rounded-full bg-neutral-300 dark:bg-neutral-700 shrink-0" />
        <span className="flex-1 h-2.5 rounded-full bg-neutral-200 dark:bg-neutral-700" />
        <Arrow className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
      </div>
    </div>
  );
}

function SwipeDirection({
  direction,
  value,
  onChange,
}: {
  direction: 'left' | 'right';
  value: SwipeActionType;
  onChange: (value: SwipeActionType) => void;
}) {
  return (
    <div className="space-y-2.5">
      <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
        Swipe {direction}
      </span>
      <SwipePreview direction={direction} action={value} />
      <SettingsChoiceGrid options={SWIPE_ACTION_OPTIONS} value={value} onSelect={onChange} columns={3} />
    </div>
  );
}

/** Touch swipe gestures on message rows (phones, tablets, touch screens). */
export function SwipeActionsSection() {
  const swipeRightAction = useGeneralSettingsStore((s) => s.swipeRightAction || 'read');
  const swipeLeftAction = useGeneralSettingsStore((s) => s.swipeLeftAction || 'delete');
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);

  return (
    <SettingsCard
      title="Swipe actions"
      icon={Hand}
      description="On touch screens, swipe a message left or right and release once the action lights up."
    >
      <SwipeDirection direction="right" value={swipeRightAction} onChange={(v) => updateSettings({ swipeRightAction: v })} />
      <SwipeDirection direction="left" value={swipeLeftAction} onChange={(v) => updateSettings({ swipeLeftAction: v })} />
    </SettingsCard>
  );
}
