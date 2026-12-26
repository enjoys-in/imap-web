import type { MailAttachment, MailMessageMetadata } from '@/types';
import { findRegisteredFolderByPath, getRegisteredFolder } from '@/lib/folders';
import {
  RULE_ACTION_LABELS,
  RULE_FIELD_LABELS,
  RULE_OPERATOR_LABELS,
  needsValue,
  type MailRule,
  type RuleAction,
  type RuleCondition,
} from './ruleTypes';

const EMAIL_ADDRESS = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const MAX_FORWARD_TARGETS = 10;

export type RuleMessage = Pick<MailMessageMetadata, 'fromAddress' | 'fromName' | 'to' | 'subject' | 'preview'> &
  Partial<Pick<MailMessageMetadata, 'cc' | 'accountId' | 'hasAttachments'>> & {
    attachments?: readonly Pick<MailAttachment, 'fileName' | 'isInline'>[];
    autoReplyOn?: boolean;
  };

const attachmentNamesOf = (message: RuleMessage): string[] =>
  message.attachments?.filter((a) => !a.isInline).map((a) => a.fileName) ?? (message.hasAttachments ? [''] : []);

export function matchesWildcard(pattern: string, text: string): boolean {
  let p = 0;
  let t = 0;
  let star = -1;
  let resume = 0;
  while (t < text.length) {
    if (pattern[p] === '*') {
      star = p++;
      resume = t;
    } else if (p < pattern.length && pattern[p] === text[t]) {
      p++;
      t++;
    } else if (star >= 0) {
      p = star + 1;
      t = ++resume;
    } else {
      return false;
    }
  }
  while (pattern[p] === '*') p++;
  return p === pattern.length;
}

function matchesText(
  values: string[],
  condition: RuleCondition,
  needle: string,
): boolean {
  const lowered = values.map((value) => value.trim().toLowerCase());
  switch (condition.operator) {
    case 'contains':
      return lowered.some((value) => value.includes(needle));
    case 'notContains':
      return !lowered.some((value) => value.includes(needle));
    case 'equals':
      return lowered.includes(needle);
    case 'endsWith':
      return lowered.some((value) => value.endsWith(needle));
    case 'matches':
      return lowered.some((value) => matchesWildcard(needle, value));
    default:
      return false;
  }
}

function matchesDomain(
  address: string,
  condition: RuleCondition,
  needle: string,
): boolean {
  const domain = needle.replace(/^@/, '');
  const host = address
    .slice(address.lastIndexOf('@') + 1)
    .trim()
    .toLowerCase();
  if (!host || !address.includes('@') || !domain) return false;
  const within = host === domain || host.endsWith(`.${domain}`);
  switch (condition.operator) {
    case 'notContains':
      return !within;
    case 'contains':
      return host.includes(domain);
    case 'matches':
      return matchesWildcard(domain, host);
    default:
      return within;
  }
}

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
  if (condition.field === 'every') return true;
  if (condition.field === 'attachment') return attachmentNamesOf(message).length > 0 === (needle !== 'no');
  if (!needle) return false;
  if (condition.field === 'attachmentName') return matchesText(attachmentNamesOf(message), condition, needle);
  if (condition.field === 'domain') return matchesDomain(message.fromAddress ?? '', condition, needle);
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
    case 'matches':
      return addresses(message, condition).some((a) => matchesWildcard(needle, a.trim().toLowerCase()));
    default:
      return false;
  }
}

export function matchesRule(rule: MailRule, message: RuleMessage): boolean {
  if (!rule.enabled || rule.conditions.length === 0 || rule.actions.length === 0) return false;
  if (rule.accountId && message.accountId && rule.accountId !== message.accountId) return false;
  if (rule.onlyWhenAutoReply && !message.autoReplyOn) return false;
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
  if (condition.field === 'every') return RULE_FIELD_LABELS.every;
  if (condition.field === 'attachment') return condition.value === 'no' ? 'Has no attachment' : 'Has an attachment';
  if (condition.field === 'domain' && condition.operator !== 'matches') {
    return `Sender domain ${condition.operator === 'notContains' ? 'is not' : 'is'} "${condition.value}"`;
  }
  return `${RULE_FIELD_LABELS[condition.field]} ${RULE_OPERATOR_LABELS[condition.operator]} "${condition.value}"`;
}

export function describeAction(action: RuleAction): string {
  if (action.type === 'forward') return `Forward to ${action.forwardTo?.join(', ') ?? ''}`;
  if (action.type !== 'move') return RULE_ACTION_LABELS[action.type];
  const folder = getRegisteredFolder(action.folderId) ?? findRegisteredFolderByPath(action.folderId ?? '');
  return `Move to ${folder?.displayName ?? 'a folder that no longer exists'}`;
}

/** A rule is runnable when it has a condition with a value and every action is complete. */
export function validateRule(rule: Pick<MailRule, 'name' | 'conditions' | 'actions'>): string | null {
  if (!rule.name.trim()) return 'Give the rule a name.';
  if (!rule.conditions.some((c) => !needsValue(c.field) || c.value.trim())) return 'Add at least one condition with a value.';
  if (rule.actions.length === 0) return 'Add at least one action.';
  if (rule.actions.some((a) => a.type === 'move' && !a.folderId)) return 'Choose the folder to move to.';
  for (const action of rule.actions) {
    if (action.type === 'reply' && !action.replyText?.trim()) return 'Write the automatic reply.';
    if (action.type !== 'forward') continue;
    if (!action.forwardTo?.length) return 'Add an address to forward to.';
    if (action.forwardTo.length > MAX_FORWARD_TARGETS) return `Forward to at most ${MAX_FORWARD_TARGETS} addresses.`;
    const invalid = action.forwardTo.find((address) => !EMAIL_ADDRESS.test(address));
    if (invalid) return `"${invalid}" is not an email address.`;
  }
  return null;
}
