'use client';

import { create } from 'zustand';
import { isArray, readPersisted, writePersisted } from '@/lib/storage/persisted';
import { migrateLegacyRules } from '@/lib/mailFilters/legacyRules';
import type { MailRule } from '@/lib/mailFilters/ruleTypes';

const STORAGE_KEY = 'airsend_mail_rules_v2';

interface MailRulesState {
  /** In the order they run. */
  rules: MailRule[];
  addRule: (rule: Omit<MailRule, 'id' | 'createdAt'>) => MailRule;
  upsertRule: (rule: MailRule) => void;
  updateRule: (id: string, patch: Partial<Omit<MailRule, 'id'>>) => void;
  deleteRule: (id: string) => void;
  toggleRule: (id: string) => void;
  /** Moves a rule up (-1) or down (+1) in the run order. */
  moveRule: (id: string, direction: -1 | 1) => void;
  /** Replaces every rule (the copy saved on the server). */
  replaceRules: (rules: MailRule[]) => void;
}

function initialRules(): MailRule[] {
  const stored = readPersisted<MailRule[] | null>(STORAGE_KEY, null, (v): v is MailRule[] => isArray(v));
  if (stored) return stored;
  const migrated = migrateLegacyRules();
  if (migrated.length) writePersisted(STORAGE_KEY, migrated);
  return migrated;
}

export const useMailRulesStore = create<MailRulesState>((set) => {
  const commit = (rules: MailRule[]) => {
    writePersisted(STORAGE_KEY, rules);
    return { rules };
  };

  return {
    rules: initialRules(),

    addRule: (input) => {
      const rule: MailRule = {
        ...input,
        id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      set((s) => commit([...s.rules, rule]));
      return rule;
    },

    upsertRule: (rule) =>
      set((s) => commit(s.rules.some((r) => r.id === rule.id) ? s.rules.map((r) => (r.id === rule.id ? rule : r)) : [...s.rules, rule])),

    updateRule: (id, patch) => set((s) => commit(s.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)))),

    deleteRule: (id) => set((s) => commit(s.rules.filter((r) => r.id !== id))),

    toggleRule: (id) => set((s) => commit(s.rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)))),

    moveRule: (id, direction) =>
      set((s) => {
        const index = s.rules.findIndex((r) => r.id === id);
        const target = index + direction;
        if (index < 0 || target < 0 || target >= s.rules.length) return s;
        const rules = [...s.rules];
        [rules[index], rules[target]] = [rules[target], rules[index]];
        return commit(rules);
      }),

    replaceRules: (rules) => set(commit(rules)),
  };
});
