import type { MailMessageMetadata } from '@/types';
import { getRegisteredFolder } from '@/lib/folders';
import {
  RULE_ACTION_LABELS,
  RULE_FIELD_LABELS,
  RULE_OPERATOR_LABELS,
  type MailRule,
  type RuleAction,
  type RuleCondition,
} from './ruleTypes';

export type RuleMessage = Pick<MailMessageMetadata, 'fromAddress' | 'fromName' | 'to' | 'subject' | 'preview'> &
  Partial<Pick<MailMessageMetadata, 'cc' | 'accountId'>>;

function fieldText(message: RuleMessage, condition: RuleCondition): string {
  switch (condition.field) {
    case 'from':
      return `${message.fromName ?? ''} <${message.fromAddress ?? ''}>`;
    case 'to':
      return `${message.to ?? ''}, ${message.cc ?? ''}`;
    case 'subject':
      return message.subject ?? '';
    default:
      return `${message.fromName ?? ''} ${message.fromAddress ?? ''} ${message.subject ?? ''} ${message.preview ?? ''}`;
  }
}

/** Address-like fields compare per address for "is exactly" and "ends with". */
function addresses(message: RuleMessage, condition: RuleCondition): string[] {
  if (condition.field === 'from') return [message.fromAddress ?? ''];
  if (condition.field === 'to') return `${message.to ?? ''},${message.cc ?? ''}`.split(/[,;]/).map((a) => (/<([^>]+)>/.exec(a)?.[1] ?? a).trim());
  return [fieldText(message, condition)];
}

export function matchesCondition(message: RuleMessage, condition: RuleCondition): boolean {
  const needle = condition.value.trim().toLowerCase();
  if (!needle) return false;
  const text = fieldText(message, condition).toLowerCase();
  switch (condition.operator) {
    case 'contains':
      return text.includes(needle);
    case 'notContains':
      return !text.includes(needle);
    case 'equals':
      return addresses(message, condition).some((a) => a.trim().toLowerCase() === needle);
    case 'endsWith':
      return addresses(message, condition).some((a) => a.trim().toLowerCase().endsWith(needle));
    default:
      return false;
  }
}

export function matchesRule(rule: MailRule, message: RuleMessage): boolean {
  if (!rule.enabled || rule.conditions.length === 0 || rule.actions.length === 0) return false;
  if (rule.accountId && message.accountId && rule.accountId !== message.accountId) return false;
  return rule.match === 'any'
    ? rule.conditions.some((c) => matchesCondition(message, c))
    : rule.conditions.every((c) => matchesCondition(message, c));
}

/** The actions to run for a message, honouring rule order and "stop processing". */
export function actionsFor(rules: readonly MailRule[], message: RuleMessage): { rule: MailRule; actions: RuleAction[] }[] {
  const out: { rule: MailRule; actions: RuleAction[] }[] = [];
  for (const rule of rules) {
    if (!matchesRule(rule, message)) continue;
    out.push({ rule, actions: rule.actions });
    if (rule.stopProcessing) break;
  }
  return out;
}

export function describeCondition(condition: RuleCondition): string {
  return `${RULE_FIELD_LABELS[condition.field]} ${RULE_OPERATOR_LABELS[condition.operator]} "${condition.value}"`;
}

export function describeAction(action: RuleAction): string {
  if (action.type !== 'move') return RULE_ACTION_LABELS[action.type];
  const folder = action.folderId ? getRegisteredFolder(action.folderId) : undefined;
  return `Move to ${folder?.displayName ?? 'a folder that no longer exists'}`;
}

/** A rule is runnable when it has a condition with a value and every action is complete. */
export function validateRule(rule: Pick<MailRule, 'name' | 'conditions' | 'actions'>): string | null {
  if (!rule.name.trim()) return 'Give the rule a name.';
  if (!rule.conditions.some((c) => c.value.trim())) return 'Add at least one condition with a value.';
  if (rule.actions.length === 0) return 'Add at least one action.';
  if (rule.actions.some((a) => a.type === 'move' && !a.folderId)) return 'Choose the folder to move to.';
  return null;
}
