import type { RuleDraft } from '@/hooks/settings/useRuleDraft';
import { readSessions, type AccountSession } from '@/lib/accounts/sessionVault';
import { getRulesFor, putFilterSection } from '@/lib/api/handlers/mailFilters';
import { toFolderPath } from '@/lib/folders';
import { useMailRulesStore } from '@/stores/useMailRulesStore';
import type { Account } from '@/types';
import type { MailRule } from './ruleTypes';

export const ALL_INBOXES = 'all';

export interface RuleScopeOption {
  value: string;
  label: string;
}

type ScopedRule = Pick<MailRule, 'accountId' | 'allAccounts'>;

export function ruleScopeOptions(accounts: readonly Account[], currentAccountId: string): RuleScopeOption[] {
  const current = accounts.filter((account) => account.id === currentAccountId);
  const others = accounts.filter((account) => account.id !== currentAccountId);
  return [
    ...[...current, ...others].map((account) => ({ value: account.id, label: account.email })),
    ...(accounts.length > 1 ? [{ value: ALL_INBOXES, label: 'All inboxes' }] : []),
  ];
}

export const scopeOf = (rule: ScopedRule, scopes: readonly RuleScopeOption[]): string =>
  rule.allAccounts ? ALL_INBOXES : rule.accountId ?? scopes[0]?.value ?? '';

export const scopePatch = (scope: string): ScopedRule =>
  scope === ALL_INBOXES ? { allAccounts: true, accountId: undefined } : { allAccounts: undefined, accountId: scope };

export const describeScope = (rule: ScopedRule, scopes: readonly RuleScopeOption[]): string => {
  const scope = scopeOf(rule, scopes);
  if (scope === ALL_INBOXES) return 'all inboxes';
  return scopes.find((option) => option.value === scope)?.label ?? 'your inbox';
};

const portable = (rule: MailRule): MailRule => ({
  ...rule,
  actions: rule.actions.map((action) =>
    action.type === 'move' ? { ...action, folderId: toFolderPath(action.folderId) } : action
  ),
});

const otherSessions = (currentAccountId: string): AccountSession[] =>
  readSessions().filter((session) => session.accountId !== currentAccountId);

async function editRemoteRules(
  sessions: AccountSession[],
  change: (rules: MailRule[], session: AccountSession) => MailRule[]
): Promise<string[]> {
  const results = await Promise.allSettled(
    sessions.map(async (session) => {
      if (session.needsSignIn) throw new Error('Sign in again');
      const rules = await getRulesFor(session.token);
      const next = change(rules, session);
      if (JSON.stringify(next) !== JSON.stringify(rules)) {
        await putFilterSection('rules', next, { token: session.token });
      }
    })
  );
  return sessions.filter((_, index) => results[index].status === 'rejected').map((session) => session.email);
}

const without = (rules: MailRule[], id: string): MailRule[] => rules.filter((rule) => rule.id !== id);

const upsert = (rules: MailRule[], rule: MailRule): MailRule[] =>
  rules.some((other) => other.id === rule.id)
    ? rules.map((other) => (other.id === rule.id ? rule : other))
    : [...rules, rule];

export async function saveScopedRule(
  draft: RuleDraft,
  currentAccountId: string,
  existing?: MailRule
): Promise<string[]> {
  const rule: MailRule = {
    ...draft,
    id: existing?.id ?? `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
  const appliesTo = (accountId: string) => Boolean(rule.allAccounts) || (rule.accountId ?? currentAccountId) === accountId;

  const affected = otherSessions(currentAccountId).filter(
    (session) => appliesTo(session.accountId) || Boolean(existing?.allAccounts)
  );
  const failed = await editRemoteRules(affected, (rules, session) =>
    appliesTo(session.accountId) ? upsert(rules, portable(rule)) : without(rules, rule.id)
  );

  const store = useMailRulesStore.getState();
  if (appliesTo(currentAccountId)) store.upsertRule(rule);
  else if (failed.length === 0) store.deleteRule(rule.id);
  else if (!existing) store.upsertRule({ ...rule, enabled: false });
  return failed;
}

export function deleteScopedRule(rule: MailRule, currentAccountId: string): Promise<string[]> {
  useMailRulesStore.getState().deleteRule(rule.id);
  if (!rule.allAccounts) return Promise.resolve([]);
  return editRemoteRules(otherSessions(currentAccountId), (rules) => without(rules, rule.id));
}

export function toggleScopedRule(rule: MailRule, currentAccountId: string): Promise<string[]> {
  useMailRulesStore.getState().toggleRule(rule.id);
  if (!rule.allAccounts) return Promise.resolve([]);
  return editRemoteRules(otherSessions(currentAccountId), (rules) =>
    rules.map((other) => (other.id === rule.id ? { ...other, enabled: !rule.enabled } : other))
  );
}
