import { useMailRulesStore } from '@/stores/useMailRulesStore';
import type { MailRule, RuleActionType } from './ruleTypes';

/**
 * One-click "always do X with mail from this sender" rules, e.g. the
 * Newsletters hub's Auto-archive. They are ordinary rules (visible and
 * editable in Settings > Mail > Rules) and run in the same incoming pipeline.
 */

export type SenderRuleAction = Extract<RuleActionType, 'archive' | 'move' | 'delete' | 'markRead'>;

const normalize = (address: string): string => address.trim().toLowerCase();

const isSenderRule = (rule: MailRule, address: string): boolean =>
  rule.conditions.length === 1 &&
  rule.conditions[0].field === 'from' &&
  rule.conditions[0].operator === 'equals' &&
  normalize(rule.conditions[0].value) === normalize(address);

/** The single-sender rule for `address`, if one exists. */
export function findSenderRule(address: string): MailRule | undefined {
  return useMailRulesStore.getState().rules.find((rule) => isSenderRule(rule, address));
}

/** Creates (or replaces the action of) the rule for `address`. `targetFolderId` is required for 'move'. */
export function addSenderRule(address: string, action: SenderRuleAction, targetFolderId?: string): MailRule {
  const store = useMailRulesStore.getState();
  const actions = [{ type: action, folderId: action === 'move' ? targetFolderId : undefined }];
  const existing = findSenderRule(address);
  if (existing) {
    store.updateRule(existing.id, { actions, enabled: true });
    return { ...existing, actions, enabled: true };
  }
  return store.addRule({
    name: `Mail from ${normalize(address)}`,
    enabled: true,
    match: 'all',
    conditions: [{ field: 'from', operator: 'equals', value: normalize(address) }],
    actions,
    stopProcessing: true,
  });
}

export function removeSenderRule(id: string): void {
  useMailRulesStore.getState().deleteRule(id);
}
