'use client';

import { useCallback, useState } from 'react';
import type { MailRule, RuleAction, RuleCondition } from '@/lib/mailFilters/ruleTypes';
import { validateRule } from '@/lib/mailFilters/ruleMatcher';

export type RuleDraft = Omit<MailRule, 'id' | 'createdAt'>;

export const EMPTY_CONDITION: RuleCondition = { field: 'from', operator: 'contains', value: '' };
export const EMPTY_ACTION: RuleAction = { type: 'archive' };

export function newRuleDraft(accountId?: string): RuleDraft {
  return {
    name: '',
    enabled: true,
    accountId,
    match: 'all',
    conditions: [{ ...EMPTY_CONDITION }],
    actions: [{ ...EMPTY_ACTION }],
    stopProcessing: false,
  };
}

function replaceAt<T>(list: T[], index: number, patch: Partial<T>): T[] {
  return list.map((item, i) => (i === index ? { ...item, ...patch } : item));
}

/** Editing state for one rule in the Rules page editor. */
export function useRuleDraft(initial: RuleDraft) {
  const [draft, setDraft] = useState<RuleDraft>(initial);
  const [error, setError] = useState<string | null>(null);

  const update = useCallback((patch: Partial<RuleDraft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setError(null);
  }, []);

  const updateCondition = useCallback((index: number, patch: Partial<RuleCondition>) => {
    setDraft((d) => ({ ...d, conditions: replaceAt(d.conditions, index, patch) }));
    setError(null);
  }, []);

  const addCondition = useCallback(() => setDraft((d) => ({ ...d, conditions: [...d.conditions, { ...EMPTY_CONDITION }] })), []);

  const removeCondition = useCallback(
    (index: number) => setDraft((d) => ({ ...d, conditions: d.conditions.filter((_, i) => i !== index) })),
    []
  );

  const updateAction = useCallback((index: number, patch: Partial<RuleAction>) => {
    setDraft((d) => ({ ...d, actions: replaceAt(d.actions, index, patch) }));
    setError(null);
  }, []);

  const addAction = useCallback(() => setDraft((d) => ({ ...d, actions: [...d.actions, { type: 'markRead' }] })), []);

  const removeAction = useCallback(
    (index: number) => setDraft((d) => ({ ...d, actions: d.actions.filter((_, i) => i !== index) })),
    []
  );

  /** The cleaned rule, or null (with `error` set) when it is incomplete. */
  const finalize = useCallback((): RuleDraft | null => {
    const cleaned: RuleDraft = {
      ...draft,
      name: draft.name.trim(),
      conditions: draft.conditions
        .map((c) => ({ ...c, value: c.value.trim() }))
        .filter((c) => c.value),
      actions: draft.actions.map((a) => (a.type === 'move' ? a : { type: a.type })),
    };
    const problem = validateRule(cleaned);
    setError(problem);
    return problem ? null : cleaned;
  }, [draft]);

  return { draft, error, update, updateCondition, addCondition, removeCondition, updateAction, addAction, removeAction, finalize };
}
