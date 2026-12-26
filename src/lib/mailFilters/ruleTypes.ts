/**
 * Inbox rules: conditions on a new message and the actions taken on it.
 * Applied client-side to new Inbox mail (see incomingFilters.ts) and on
 * demand from Settings > Mail > Rules ("Run now").
 */

export type RuleField = 'from' | 'domain' | 'to' | 'subject' | 'any' | 'attachment' | 'attachmentName' | 'every';
export type RuleOperator = 'contains' | 'notContains' | 'equals' | 'endsWith' | 'matches';

export interface RuleCondition {
  field: RuleField;
  operator: RuleOperator;
  value: string;
}

export type RuleActionType = 'move' | 'archive' | 'delete' | 'junk' | 'markRead' | 'flag' | 'forward' | 'reply';

export interface RuleAction {
  type: RuleActionType;
  /** Target folder id for 'move'. */
  folderId?: string;
  forwardTo?: string[];
  replyText?: string;
}

export interface MailRule {
  id: string;
  name: string;
  enabled: boolean;
  /** Limits the rule to one account; undefined = every account. */
  accountId?: string;
  allAccounts?: boolean;
  /** 'all': every condition must match; 'any': one is enough. */
  match: 'all' | 'any';
  conditions: RuleCondition[];
  actions: RuleAction[];
  /** Skip later rules once this one matched. */
  stopProcessing: boolean;
  onlyWhenAutoReply?: boolean;
  createdAt: string;
}

export const RULE_FIELD_LABELS: Record<RuleField, string> = {
  every: 'Every message',
  from: 'Sender',
  domain: 'Sender domain',
  to: 'Recipients (To/Cc)',
  subject: 'Subject',
  any: 'Sender, subject or preview',
  attachment: 'Attachment',
  attachmentName: 'Attachment name',
};

export const RULE_OPERATOR_LABELS: Record<RuleOperator, string> = {
  contains: 'contains',
  notContains: 'does not contain',
  equals: 'is exactly',
  endsWith: 'ends with',
  matches: 'matches pattern (* = anything)',
};

export const RULE_ACTION_LABELS: Record<RuleActionType, string> = {
  move: 'Move to folder',
  archive: 'Archive',
  delete: 'Block: delete (move to Trash)',
  junk: 'Block: move to Junk',
  markRead: 'Mark as read',
  flag: 'Flag',
  forward: 'Forward to',
  reply: 'Send an automatic reply',
};

export const OPERATORS_BY_FIELD: Record<RuleField, readonly RuleOperator[]> = {
  every: ['equals'],
  from: ['contains', 'notContains', 'equals', 'endsWith', 'matches'],
  domain: ['equals', 'notContains', 'matches'],
  to: ['contains', 'notContains', 'equals', 'endsWith', 'matches'],
  subject: ['contains', 'notContains', 'equals', 'endsWith', 'matches'],
  any: ['contains', 'notContains', 'matches'],
  attachment: ['equals'],
  attachmentName: ['contains', 'notContains', 'equals', 'endsWith', 'matches'],
};

export const needsValue = (field: RuleField): boolean => field !== 'every' && field !== 'attachment';

export const SERVER_ONLY_ACTIONS: ReadonlySet<RuleActionType> = new Set(['forward', 'reply']);

/** Actions that take the message out of the Inbox. */
export const REMOVING_ACTIONS: ReadonlySet<RuleActionType> = new Set(['move', 'archive', 'delete', 'junk']);
