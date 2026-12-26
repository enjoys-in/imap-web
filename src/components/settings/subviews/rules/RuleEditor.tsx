'use client';

import React from 'react';
import { AlertCircle, Plus } from '@/components/ui/icons';
import {
  SETTINGS_BUTTON_CLASS,
  SETTINGS_INPUT_CLASS,
  SettingsCard,
  SettingsChoiceGrid,
  SettingsField,
  SettingsToggle,
} from '@/components/settings/ui';
import { useRuleDraft, type RuleDraft } from '@/hooks/settings/useRuleDraft';
import type { MailFolder } from '@/types';
import { cn } from '@/lib/utils';
import { RuleActionRow, RuleConditionRow } from './RuleEditorRows';

interface RuleEditorProps {
  title: string;
  initial: RuleDraft;
  folders: readonly MailFolder[];
  onSave: (rule: RuleDraft) => void;
  onCancel: () => void;
}

const MATCH_OPTIONS = [
  { value: 'all', label: 'All conditions', description: 'Every condition must match.' },
  { value: 'any', label: 'Any condition', description: 'One matching condition is enough.' },
] as const;

export function RuleEditor({ title, initial, folders, onSave, onCancel }: RuleEditorProps) {
  const rule = useRuleDraft(initial);
  const { draft } = rule;

  const handleSave = () => {
    const cleaned = rule.finalize();
    if (cleaned) onSave(cleaned);
  };

  return (
    <SettingsCard title={title} className="border-[#0078d4]">
      <SettingsField label="Name" stacked>
        <input
          type="text"
          value={draft.name}
          onChange={(e) => rule.update({ name: e.target.value })}
          placeholder="e.g. File invoices"
          className={cn(SETTINGS_INPUT_CLASS, 'w-full')}
        />
      </SettingsField>

      <SettingsField label="When a new message arrives in the Inbox and matches" stacked>
        <div className="space-y-2">
          <SettingsChoiceGrid options={MATCH_OPTIONS} value={draft.match} onSelect={(match) => rule.update({ match })} />
          {draft.conditions.map((condition, i) => (
            <RuleConditionRow
              key={i}
              condition={condition}
              onChange={(patch) => rule.updateCondition(i, patch)}
              onRemove={() => rule.removeCondition(i)}
              canRemove={draft.conditions.length > 1}
            />
          ))}
          <button type="button" onClick={rule.addCondition} className={SETTINGS_BUTTON_CLASS}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add condition</span>
          </button>
        </div>
      </SettingsField>

      <SettingsField label="Do the following" stacked>
        <div className="space-y-2">
          {draft.actions.map((action, i) => (
            <RuleActionRow
              key={i}
              action={action}
              folders={folders}
              onChange={(patch) => rule.updateAction(i, patch)}
              onRemove={() => rule.removeAction(i)}
              canRemove={draft.actions.length > 1}
            />
          ))}
          <button type="button" onClick={rule.addAction} className={SETTINGS_BUTTON_CLASS}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add action</span>
          </button>
        </div>
      </SettingsField>

      <SettingsToggle
        label="Stop processing more rules"
        description="Later rules are skipped for a message this rule matched."
        checked={draft.stopProcessing}
        onChange={(stopProcessing) => rule.update({ stopProcessing })}
      />

      <div className="flex flex-wrap items-center justify-end gap-2">
        {rule.error && (
          <span className="mr-auto flex items-center gap-1.5 text-red-600 dark:text-red-400 font-medium">
            <AlertCircle className="w-3.5 h-3.5" />
            {rule.error}
          </span>
        )}
        <button type="button" onClick={onCancel} className={SETTINGS_BUTTON_CLASS}>
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="h-8 px-4 bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-semibold rounded cursor-pointer shadow-xs"
        >
          Save rule
        </button>
      </div>
    </SettingsCard>
  );
}
