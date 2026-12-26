'use client';

import React from 'react';
import { AlertCircle, Plus } from '@/components/ui/icons';
import {
  SETTINGS_BUTTON_CLASS,
  SETTINGS_INPUT_CLASS,
  SettingsCard,
  SettingsChoiceGrid,
  SettingsField,
  SettingsSelect,
  SettingsToggle,
} from '@/components/settings/ui';
import { useRuleDraft, type RuleDraft } from '@/hooks/settings/useRuleDraft';
import { scopeOf, scopePatch, type RuleScopeOption } from '@/lib/mailFilters/ruleScope';
import { SERVER_ONLY_ACTIONS } from '@/lib/mailFilters/ruleTypes';
import { useServerFilteringStore } from '@/stores/useServerFilteringStore';
import type { MailFolder } from '@/types';
import { cn } from '@/lib/utils';
import { RuleActionRow, RuleConditionRow } from './RuleEditorRows';

interface RuleEditorProps {
  title: string;
  initial: RuleDraft;
  folders: readonly MailFolder[];
  scopes: readonly RuleScopeOption[];
  onSave: (rule: RuleDraft) => void;
  onCancel: () => void;
}

const MATCH_OPTIONS = [
  { value: 'all', label: 'All conditions', description: 'Every condition must match.' },
  { value: 'any', label: 'Any condition', description: 'One matching condition is enough.' },
] as const;

export function RuleEditor({ title, initial, folders, scopes, onSave, onCancel }: RuleEditorProps) {
  const rule = useRuleDraft(initial);
  const { draft } = rule;
  const serverRuns = useServerFilteringStore((s) => Boolean(s.status?.enabled));
  const usesServer = draft.onlyWhenAutoReply || draft.actions.some((a) => SERVER_ONLY_ACTIONS.has(a.type));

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

      {scopes.length > 1 && (
        <SettingsField label="Applies to" description="One inbox, or the inbox of every account you are signed in to.">
          <SettingsSelect
            value={scopeOf(draft, scopes)}
            options={scopes}
            onChange={(scope) => rule.update(scopePatch(scope))}
            className="min-w-52"
          />
        </SettingsField>
      )}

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

      <SettingsToggle
        label="Only while automatic replies are on"
        description="The rule is paused unless your automatic (vacation) replies are switched on and within their dates."
        checked={Boolean(draft.onlyWhenAutoReply)}
        onChange={(onlyWhenAutoReply) => rule.update({ onlyWhenAutoReply })}
      />

      {usesServer && (
        <p className={cn('flex items-start gap-1.5', serverRuns ? 'text-neutral-500 dark:text-neutral-400' : 'text-amber-600 dark:text-amber-400')}>
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-px" />
          {serverRuns
            ? 'Forwarding and replies happen on the server for new mail only. Bounces, loops and mailing lists are skipped, and each sender gets one automatic reply a day.'
            : 'Your mail server connection does not run rules right now, so forwarding and automatic replies in this rule will not happen.'}
        </p>
      )}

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
