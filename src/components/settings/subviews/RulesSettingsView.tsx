'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ArrowRight } from 'lucide-react';
import { useToastStore, useMailStore } from '@/stores';
import { useMailMetaStore, type EmailRuleItem } from '@/stores/useMailMetaStore';
import { settingsApi } from '@/lib/api';

export function RulesSettingsView() {
  const selectedAccountId = useMailStore((s) => s.selectedAccountId);
  const rules = useMailMetaStore((s) => s.rules);
  const setRules = useMailMetaStore((s) => s.setRules);
  const addRule = useMailMetaStore((s) => s.addRule);
  const toggleRule = useMailMetaStore((s) => s.toggleRule);
  const deleteRule = useMailMetaStore((s) => s.deleteRule);

  const [isAdding, setIsAdding] = useState(false);
  const [ruleName, setRuleName] = useState('');
  const [conditionType, setConditionType] = useState('sender');
  const [conditionValue, setConditionValue] = useState('');
  const [actionType, setActionType] = useState('archive');
  const addToast = useToastStore((s) => s.addToast);

  useEffect(() => {
    let cancelled = false;
    settingsApi
      .getMailRules(selectedAccountId || undefined)
      .then((serverList) => {
        if (cancelled || !serverList.length) return;
        const current = useMailMetaStore.getState().rules;
        const existingIds = new Set(current.map((r) => r.id));
        const merged = [
          ...current,
          ...serverList.filter((r) => !existingIds.has(r.id)),
        ];
        if (merged.length !== current.length) setRules(merged);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedAccountId, setRules]);

  const handleToggle = (id: string) => {
    toggleRule(id);
    addToast({ title: 'Rule updated', description: 'Saved locally.', type: 'info' });
  };

  const handleDelete = (id: string, name: string) => {
    deleteRule(id);
    addToast({ title: 'Rule deleted', description: `Removed "${name}"`, type: 'info' });
  };

  const handleCreate = () => {
    if (!ruleName.trim() || !conditionValue.trim()) return;
    const condText =
      conditionType === 'sender'
        ? `Sender contains "${conditionValue.trim()}"`
        : `Subject contains "${conditionValue.trim()}"`;
    const actionText =
      actionType === 'archive'
        ? 'Move to Archive'
        : actionType === 'flag'
        ? 'Flag message'
        : 'Mark as read';

    const newRule: EmailRuleItem = {
      id: `rule-${Date.now()}`,
      name: ruleName.trim(),
      condition: condText,
      action: actionText,
      enabled: true,
      accountId: selectedAccountId || undefined,
    };

    addRule(newRule);
    setIsAdding(false);
    setRuleName('');
    setConditionValue('');
    addToast({
      title: 'Rule created',
      description: `Rule "${newRule.name}" saved and active.`,
      type: 'success',
    });
  };

  return (
    <div className="max-w-3xl space-y-6 text-xs text-neutral-800 dark:text-neutral-200">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">Rules</h2>
          <p className="text-neutral-500 mt-0.5">
            Automate how incoming email messages are organized, moved, or tagged. Saved persistently across reloads.
          </p>
        </div>

        <button
          onClick={() => setIsAdding((v) => !v)}
          className="h-8 px-3 bg-[#0078d4] hover:bg-[#106ebe] text-white rounded font-medium flex items-center gap-1.5 cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add new rule</span>
        </button>
      </div>

      {isAdding && (
        <div className="p-4 border border-[#0078d4] rounded-lg bg-neutral-50 dark:bg-[#1a1a1a] space-y-3">
          <h3 className="font-bold text-neutral-900 dark:text-neutral-100">Create new rule</h3>
          <div>
            <label className="block text-neutral-500 mb-1">Rule name:</label>
            <input
              type="text"
              placeholder="e.g. Move recruitment notices"
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              className="w-full h-8 px-2.5 bg-white dark:bg-[#252525] border border-neutral-300 dark:border-neutral-700 rounded text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-neutral-500 mb-1">If message matches:</label>
              <div className="flex gap-2">
                <select
                  value={conditionType}
                  onChange={(e) => setConditionType(e.target.value)}
                  className="h-8 px-2 bg-white dark:bg-[#252525] border border-neutral-300 dark:border-neutral-700 rounded text-xs"
                >
                  <option value="sender">Sender contains</option>
                  <option value="subject">Subject contains</option>
                </select>
                <input
                  type="text"
                  placeholder="Keyword or address..."
                  value={conditionValue}
                  onChange={(e) => setConditionValue(e.target.value)}
                  className="h-8 px-2 bg-white dark:bg-[#252525] border border-neutral-300 dark:border-neutral-700 rounded text-xs flex-1"
                />
              </div>
            </div>

            <div>
              <label className="block text-neutral-500 mb-1">Perform action:</label>
              <select
                value={actionType}
                onChange={(e) => setActionType(e.target.value)}
                className="w-full h-8 px-2 bg-white dark:bg-[#252525] border border-neutral-300 dark:border-neutral-700 rounded text-xs"
              >
                <option value="archive">Move to Archive</option>
                <option value="flag">Flag message</option>
                <option value="read">Mark as read</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setIsAdding(false)}
              className="h-8 px-3 rounded hover:bg-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleCreate}
              className="h-8 px-4 bg-[#0078d4] text-white rounded font-medium cursor-pointer"
            >
              Save rule
            </button>
          </div>
        </div>
      )}

      <div className="border border-neutral-200 dark:border-neutral-800 rounded-lg divide-y divide-neutral-200 dark:divide-neutral-800 bg-white dark:bg-[#1c1c1c] overflow-hidden">
        {rules.length === 0 && (
          <div className="p-4 text-center text-neutral-400">No rules yet.</div>
        )}
        {rules.map((rule) => (
          <div
            key={rule.id}
            className="p-3.5 flex items-center justify-between hover:bg-neutral-50 dark:hover:bg-[#222222] transition-colors"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-bold text-neutral-900 dark:text-neutral-100">{rule.name}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    rule.enabled
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-500'
                  }`}
                >
                  {rule.enabled ? 'Active' : 'Paused'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-neutral-500 text-[11px]">
                <span>{rule.condition}</span>
                <ArrowRight className="w-3 h-3 opacity-60" />
                <span className="font-medium text-[#0078d4]">{rule.action}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleToggle(rule.id)}
                className="px-2.5 py-1 text-xs rounded border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
              >
                {rule.enabled ? 'Pause' : 'Activate'}
              </button>
              <button
                onClick={() => handleDelete(rule.id, rule.name)}
                className="p-1.5 text-neutral-400 hover:text-red-500 rounded cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
