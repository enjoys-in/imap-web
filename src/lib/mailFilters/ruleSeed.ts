import type { RuleDraft } from '@/hooks/settings/useRuleDraft';
import { useToastStore } from '@/stores/useToastStore';
import type { MailMessageMetadata } from '@/types';
import { addSenderRule } from './senderRules';
import type { RuleCondition } from './ruleTypes';

const SEED_KEY = 'airsend_rule_seed';
const RULES_PATH = '/settings/mail/rules';
const REPLY_PREFIX = /^\s*(?:(?:re|fwd?|aw|wg)\s*:\s*)+/i;

export type RuleSeed = Partial<RuleDraft>;

const senderCondition = (address: string): RuleCondition => ({ field: 'from', operator: 'equals', value: address.toLowerCase() });

export function ruleFromMessage(email: MailMessageMetadata): RuleSeed {
  const subject = email.subject.replace(REPLY_PREFIX, '').trim();
  const conditions: RuleCondition[] = email.fromAddress ? [senderCondition(email.fromAddress)] : [];
  if (subject) conditions.push({ field: 'subject', operator: 'contains', value: subject });
  if (email.hasAttachments) conditions.push({ field: 'attachment', operator: 'equals', value: 'yes' });
  return { name: `Mail from ${email.fromName || email.fromAddress}`, conditions };
}

export function forwardRuleFor(email: MailMessageMetadata): RuleSeed {
  return {
    name: `Forward mail from ${email.fromAddress}`,
    conditions: [senderCondition(email.fromAddress)],
    actions: [{ type: 'forward', forwardTo: [] }],
  };
}

export function openRuleEditor(seed: RuleSeed): void {
  try {
    window.sessionStorage.setItem(SEED_KEY, JSON.stringify(seed));
  } catch {}
  window.location.assign(RULES_PATH);
}

export function takeRuleSeed(): RuleSeed | null {
  try {
    const raw = window.sessionStorage.getItem(SEED_KEY);
    window.sessionStorage.removeItem(SEED_KEY);
    return raw ? (JSON.parse(raw) as RuleSeed) : null;
  } catch {
    return null;
  }
}

export function alwaysArchiveSender(address: string): void {
  addSenderRule(address, 'archive');
  useToastStore.getState().addToast({
    title: 'Rule created',
    description: `New mail from ${address} will go straight to Archive.`,
    type: 'success',
    actions: [{ label: 'Manage rules', onClick: () => window.location.assign(RULES_PATH) }],
  });
}
