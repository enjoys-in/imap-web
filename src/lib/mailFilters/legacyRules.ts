import type { MailRule, RuleActionType, RuleField } from './ruleTypes';

/**
 * Rules saved by the old Rules page were free text ("Sender contains "x"" →
 * "Move to Archive") in the mail-meta store and were never applied. This
 * turns the ones it can read into structured rules, once.
 */

const LEGACY_KEY = 'airsend_mail_meta_v1';

interface LegacyRule {
  id?: string;
  name?: string;
  condition?: string;
  action?: string;
  enabled?: boolean;
  accountId?: string;
}

const LEGACY_FIELDS: Record<string, RuleField> = { sender: 'from', subject: 'subject' };
const LEGACY_ACTIONS: Record<string, RuleActionType> = {
  'move to archive': 'archive',
  'flag message': 'flag',
  'mark as read': 'markRead',
};

function convert(legacy: LegacyRule): MailRule | null {
  const condition = /^(Sender|Subject) contains "(.*)"$/i.exec(legacy.condition ?? '');
  const action = LEGACY_ACTIONS[(legacy.action ?? '').trim().toLowerCase()];
  if (!condition || !action || !condition[2].trim()) return null;
  return {
    id: legacy.id || `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: legacy.name?.trim() || 'Imported rule',
    enabled: legacy.enabled !== false,
    accountId: legacy.accountId,
    match: 'all',
    conditions: [{ field: LEGACY_FIELDS[condition[1].toLowerCase()], operator: 'contains', value: condition[2] }],
    actions: [{ type: action }],
    stopProcessing: false,
    createdAt: new Date().toISOString(),
  };
}

export function migrateLegacyRules(): MailRule[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LEGACY_KEY) || 'null') as { rules?: LegacyRule[] } | null;
    if (!Array.isArray(parsed?.rules)) return [];
    return parsed.rules.map(convert).filter((r): r is MailRule => r !== null);
  } catch {
    return [];
  }
}
