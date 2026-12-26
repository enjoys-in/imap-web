'use client';

import React, { useState } from 'react';
import { ListFilter, Play, Plus } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SettingsCard, SettingsPage } from '@/components/settings/ui';
import { newRuleDraft, type RuleDraft } from '@/hooks/settings/useRuleDraft';
import { useRunFiltersNow } from '@/hooks/settings/useRunFiltersNow';
import { useFilterRunsWhere } from '@/hooks/useFilterRunsWhere';
import { useFolders } from '@/hooks/useEmailsQuery';
import { useMailRulesStore } from '@/stores/useMailRulesStore';
import { useMailStore } from '@/stores/useMailStore';
import { useToastStore } from '@/stores/useToastStore';
import { RuleEditor } from './RuleEditor';
import { RuleListItem } from './RuleListItem';

const RULE_STEPS = { rules: true } as const;

export function RulesSettingsView() {
  const accountId = useMailStore((s) => s.selectedAccountId);
  const { data: folders = [] } = useFolders(accountId);
  const rules = useMailRulesStore((s) => s.rules);
  const { addRule, updateRule, deleteRule, toggleRule, moveRule } = useMailRulesStore.getState();
  const addToast = useToastStore((s) => s.addToast);
  const { run, isRunning } = useRunFiltersNow(RULE_STEPS, 'Rules');
  const runsWhere = useFilterRunsWhere();
  /** 'new', a rule id being edited, or null. */
  const [editing, setEditing] = useState<string | null>(null);

  const editingRule = editing && editing !== 'new' ? rules.find((r) => r.id === editing) : undefined;

  const handleSave = (draft: RuleDraft) => {
    if (editingRule) updateRule(editingRule.id, draft);
    else addRule(draft);
    setEditing(null);
    addToast({ title: 'Rule saved', description: `"${draft.name}" applies to new Inbox mail.`, type: 'success' });
  };

  const handleDelete = (id: string, name: string) => {
    deleteRule(id);
    if (editing === id) setEditing(null);
    addToast({ title: 'Rule deleted', description: `Removed "${name}".`, type: 'info' });
  };

  return (
    <SettingsPage
      title="Rules"
      description={`Sort new Inbox mail automatically: move, archive, delete, mark as read or flag. Rules run in order ${runsWhere}.`}
      actions={
        <>
          <button type="button" onClick={() => void run()} disabled={isRunning || !rules.some((r) => r.enabled)} className={SETTINGS_BUTTON_CLASS}>
            <Play className="w-3.5 h-3.5" />
            <span>{isRunning ? 'Running…' : 'Run on Inbox now'}</span>
          </button>
          <button
            type="button"
            onClick={() => setEditing('new')}
            className="h-8 px-3 bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New rule</span>
          </button>
        </>
      }
    >
      {editing && (
        <RuleEditor
          key={editing}
          title={editingRule ? `Edit "${editingRule.name}"` : 'New rule'}
          initial={editingRule ?? newRuleDraft()}
          folders={folders}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
        />
      )}

      <SettingsCard
        title="Your rules"
        icon={ListFilter}
        description={rules.length ? 'Toggle a rule to pause it. Arrows change the order rules run in.' : undefined}
      >
        {rules.length === 0 ? (
          <p className="text-neutral-500 dark:text-neutral-400">No rules yet. Create one to sort new mail automatically.</p>
        ) : (
          rules.map((rule, i) => (
            <RuleListItem
              key={rule.id}
              rule={rule}
              isFirst={i === 0}
              isLast={i === rules.length - 1}
              onToggle={() => toggleRule(rule.id)}
              onEdit={() => setEditing(rule.id)}
              onDelete={() => handleDelete(rule.id, rule.name)}
              onMove={(direction) => moveRule(rule.id, direction)}
            />
          ))
        )}
      </SettingsCard>
    </SettingsPage>
  );
}
