'use client';

import { useCallback, useState } from 'react';
import { needsValue, OPERATORS_BY_FIELD, type MailRule, type RuleAction, type RuleCondition } from '@/lib/mailFilters/ruleTypes';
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

const splitAddresses = (values: readonly string[] = []): string[] => [
  ...new Set(
    values
      .join(',')
      .split(/[,;\s]+/)
      .map((address) => address.trim().toLowerCase())
      .filter(Boolean)
  ),
];

function cleanAction(action: RuleAction): RuleAction {
  switch (action.type) {
    case 'move':
      return { type: 'move', folderId: action.folderId };
    case 'forward':
      return { type: 'forward', forwardTo: splitAddresses(action.forwardTo) };
    case 'reply':
      return { type: 'reply', replyText: action.replyText?.trim() ?? '' };
    default:
      return { type: action.type };
  }
}

function withValidOperator(condition: RuleCondition): RuleCondition {
  const operators = OPERATORS_BY_FIELD[condition.field];
  const operator = operators.includes(condition.operator) ? condition.operator : operators[0];
  if (condition.field === 'every') return { ...condition, operator, value: '' };
  if (condition.field === 'attachment') return { ...condition, operator, value: condition.value === 'no' ? 'no' : 'yes' };
  return { ...condition, operator };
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
    setDraft((d) => ({ ...d, conditions: replaceAt(d.conditions, index, withValidOperator({ ...d.conditions[index], ...patch })) }));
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
        .filter((c) => c.value || !needsValue(c.field)),
      actions: draft.actions.map(cleanAction),
    };
    const problem = validateRule(cleaned);
    setError(problem);
    return problem ? null : cleaned;
  }, [draft]);

  return { draft, error, update, updateCondition, addCondition, removeCondition, updateAction, addAction, removeAction, finalize };
}
