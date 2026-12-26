'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ListFilter, Play, Plus } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SettingsCard, SettingsPage } from '@/components/settings/ui';
import { newRuleDraft, type RuleDraft } from '@/hooks/settings/useRuleDraft';
import { useRunFiltersNow } from '@/hooks/settings/useRunFiltersNow';
import { useFilterRunsWhere } from '@/hooks/useFilterRunsWhere';
import { useFolders } from '@/hooks/useEmailsQuery';
import { useSession } from '@/components/providers/SessionProvider';
import {
  deleteScopedRule,
  describeScope,
  ruleScopeOptions,
  saveScopedRule,
  toggleScopedRule,
} from '@/lib/mailFilters/ruleScope';
import { takeRuleSeed, type RuleSeed } from '@/lib/mailFilters/ruleSeed';
import type { MailRule } from '@/lib/mailFilters/ruleTypes';
import { useMailRulesStore } from '@/stores/useMailRulesStore';
import { useMailStore } from '@/stores/useMailStore';
import { useToastStore } from '@/stores/useToastStore';
import { RuleEditor } from './RuleEditor';
import { RuleListItem } from './RuleListItem';

const RULE_STEPS = { rules: true } as const;

export function RulesSettingsView() {
  const { account, accounts } = useSession();
  const mailAccountId = useMailStore((s) => s.selectedAccountId);
  const accountId = account?.id || mailAccountId;
  const { data: folders = [] } = useFolders(accountId);
  const rules = useMailRulesStore((s) => s.rules);
  const { moveRule } = useMailRulesStore.getState();
  const scopes = useMemo(() => ruleScopeOptions(accounts, accountId), [accounts, accountId]);
  const [seed, setSeed] = useState<RuleSeed | null>(null);
  const addToast = useToastStore((s) => s.addToast);
  const { run, isRunning } = useRunFiltersNow(RULE_STEPS, 'Rules');
  const runsWhere = useFilterRunsWhere();
  /** 'new', a rule id being edited, or null. */
  const [editing, setEditing] = useState<string | null>(null);

  const editingRule = editing && editing !== 'new' ? rules.find((r) => r.id === editing) : undefined;

  useEffect(() => {
    const taken = takeRuleSeed();
    if (!taken) return;
    queueMicrotask(() => {
      setSeed(taken);
      setEditing('new');
    });
  }, []);

  const reportFailures = (failed: string[]) => {
    if (failed.length === 0) return false;
    addToast({
      title: 'Not saved for every account',
      description: `Could not update ${failed.join(', ')}. Save the rule again to retry.`,
      type: 'warning',
    });
    return true;
  };

  const closeEditor = () => {
    setEditing(null);
    setSeed(null);
  };

  const handleSave = async (draft: RuleDraft) => {
    closeEditor();
    const failed = await saveScopedRule(draft, accountId, editingRule);
    if (reportFailures(failed)) return;
    addToast({ title: 'Rule saved', description: `"${draft.name}" applies to new mail in ${describeScope(draft, scopes)}.`, type: 'success' });
  };

  const handleDelete = async (rule: MailRule) => {
    if (editing === rule.id) closeEditor();
    const failed = await deleteScopedRule(rule, accountId);
    if (reportFailures(failed)) return;
    addToast({ title: 'Rule deleted', description: `Removed "${rule.name}".`, type: 'info' });
  };

  return (
    <SettingsPage
      title="Rules"
      description={`Sort new Inbox mail automatically: move, archive, block, forward, reply, mark as read or flag. Rules run in order ${runsWhere}.`}
      actions={
        <>
          <button type="button" onClick={() => void run()} disabled={isRunning || !rules.some((r) => r.enabled)} className={SETTINGS_BUTTON_CLASS}>
            <Play className="w-3.5 h-3.5" />
            <span>{isRunning ? 'Running…' : 'Run on Inbox now'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSeed(null);
              setEditing('new');
            }}
            className="h-8 px-3 bg-accent hover:bg-accent-hover text-white text-xs font-semibold rounded flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New rule</span>
          </button>
        </>
      }
    >
      {editing && accountId && (
        <RuleEditor
          key={editing + (seed ? '-seeded' : '')}
          title={editingRule ? `Edit "${editingRule.name}"` : 'New rule'}
          initial={editingRule ?? { ...newRuleDraft(accountId), ...seed }}
          folders={folders}
          scopes={scopes}
          onSave={handleSave}
          onCancel={closeEditor}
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
              onToggle={() => void toggleScopedRule(rule, accountId).then(reportFailures)}
              onEdit={() => {
                setSeed(null);
                setEditing(rule.id);
              }}
              onDelete={() => void handleDelete(rule)}
              onMove={(direction) => moveRule(rule.id, direction)}
            />
          ))
        )}
      </SettingsCard>
    </SettingsPage>
  );
}
