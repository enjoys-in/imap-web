/**
 * Inbox rules: conditions on a new message and the actions taken on it.
 * Applied client-side to new Inbox mail (see incomingFilters.ts) and on
 * demand from Settings > Mail > Rules ("Run now").
 */

export type RuleField = 'from' | 'to' | 'subject' | 'any';
export type RuleOperator = 'contains' | 'notContains' | 'equals' | 'endsWith';

export interface RuleCondition {
  field: RuleField;
  operator: RuleOperator;
  value: string;
}

export type RuleActionType = 'move' | 'archive' | 'delete' | 'junk' | 'markRead' | 'flag';

export interface RuleAction {
  type: RuleActionType;
  /** Target folder id for 'move'. */
  folderId?: string;
}

export interface MailRule {
  id: string;
  name: string;
  enabled: boolean;
  /** Limits the rule to one account; undefined = every account. */
  accountId?: string;
  /** 'all': every condition must match; 'any': one is enough. */
  match: 'all' | 'any';
  conditions: RuleCondition[];
  actions: RuleAction[];
  /** Skip later rules once this one matched. */
  stopProcessing: boolean;
  createdAt: string;
}

export const RULE_FIELD_LABELS: Record<RuleField, string> = {
  from: 'Sender',
  to: 'Recipients (To/Cc)',
  subject: 'Subject',
  any: 'Sender, subject or preview',
};

export const RULE_OPERATOR_LABELS: Record<RuleOperator, string> = {
  contains: 'contains',
  notContains: 'does not contain',
  equals: 'is exactly',
  endsWith: 'ends with',
};

export const RULE_ACTION_LABELS: Record<RuleActionType, string> = {
  move: 'Move to folder',
  archive: 'Archive',
  delete: 'Delete (move to Trash)',
  junk: 'Move to Junk',
  markRead: 'Mark as read',
  flag: 'Flag',
};

/** Actions that take the message out of the Inbox. */
export const REMOVING_ACTIONS: ReadonlySet<RuleActionType> = new Set(['move', 'archive', 'delete', 'junk']);
