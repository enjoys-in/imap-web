import { findRegisteredSpecialFolder } from '@/lib/folders';
import { useContactsStore } from '@/stores/useContactsStore';
import { useJunkFilterStore } from '@/stores/useJunkFilterStore';
import { useMailRulesStore } from '@/stores/useMailRulesStore';
import { isMessageMuted, useMutedThreadsStore } from '@/stores/useMutedThreadsStore';
import { useSenderScreenerStore } from '@/stores/useSenderScreenerStore';
import { useMailStore } from '@/stores/useMailStore';
import type { MailMessageMetadata } from '@/types';
import { junkVerdict, type JunkCheckInput } from './junkMatcher';
import { actionsFor } from './ruleMatcher';
import { runFilterActions } from './filterActions';
import { REMOVING_ACTIONS, SERVER_ONLY_ACTIONS, type MailRule, type RuleAction } from './ruleTypes';

/**
 * What happens to one new Inbox message, in order: muted conversation →
 * junk lists → first-time sender screener → rules.
 */

/** removed: left the folder · silenced: stays but no alert · changed: flagged/read by a rule · kept: untouched. */
export type FilterOutcome = 'removed' | 'silenced' | 'changed' | 'kept';

export interface FilterContext {
  rules: MailRule[];
  junk: JunkCheckInput & { blockedAction: 'junk' | 'delete' };
  screenerEnabled: boolean;
  /** Senders seen before: decided in the screener, already in loaded mail, or written to. */
  knownSenders: Set<string>;
}

export type FilterSteps = { muted?: boolean; junk?: boolean; screener?: boolean; rules?: boolean };

const ALL_STEPS: FilterSteps = { muted: true, junk: true, screener: true, rules: true };

const addressOf = (entry: string): string => (/<([^>]+)>/.exec(entry)?.[1] ?? entry).trim().toLowerCase();

/** Snapshot of every filter setting; `exclude` keeps the new messages out of "seen before". */
export function buildFilterContext(exclude: ReadonlySet<string> = new Set()): FilterContext {
  const junk = useJunkFilterStore.getState();
  const screener = useSenderScreenerStore.getState();
  const contacts = new Set(useContactsStore.getState().contacts.map((c) => c.email.trim().toLowerCase()));
  const knownSenders = new Set<string>(screener.decided);
  const sentIds = new Set(
    ['Sent', 'Drafts'].map((s) => findRegisteredSpecialFolder(s as 'Sent' | 'Drafts')?.id).filter(Boolean)
  );
  for (const m of useMailStore.getState().localEmails) {
    if (exclude.has(m.id)) continue;
    if (sentIds.has(m.folderId)) m.to.split(/[,;]/).forEach((t) => knownSenders.add(addressOf(t)));
    else if (m.fromAddress) knownSenders.add(m.fromAddress.toLowerCase());
  }
  return {
    rules: useMailRulesStore.getState().rules.filter((r) => r.enabled),
    junk: {
      blockedSenders: junk.blockedSenders,
      safeSenders: junk.safeSenders,
      trustContacts: junk.trustContacts,
      safeSendersOnly: junk.safeSendersOnly,
      blockedAction: junk.blockedAction,
      contacts,
    },
    screenerEnabled: screener.enabled,
    knownSenders,
  };
}

/** Whether any filter could act on new mail (saves a fetch when none can). */
export function hasActiveFilters(ctx: FilterContext): boolean {
  const { junk } = ctx;
  return (
    ctx.rules.length > 0 ||
    junk.blockedSenders.length > 0 ||
    junk.safeSendersOnly ||
    ctx.screenerEnabled ||
    useMutedThreadsStore.getState().threads.length > 0
  );
}

const junkAction = (ctx: FilterContext): RuleAction[] => [{ type: ctx.junk.blockedAction === 'delete' ? 'delete' : 'junk' }];

async function outcomeOf(message: MailMessageMetadata, actions: RuleAction[]): Promise<FilterOutcome> {
  return (await runFilterActions(message, actions)) ? 'removed' : 'kept';
}

/** `act: false` only predicts the outcome (the server filters; used to skip new-mail alerts). */
export async function filterMessage(
  message: MailMessageMetadata,
  ctx: FilterContext,
  steps: FilterSteps = ALL_STEPS,
  act = true
): Promise<FilterOutcome> {
  const sender = (message.fromAddress || '').toLowerCase();

  if (steps.muted && isMessageMuted(message)) {
    if (act) await runFilterActions(message, [{ type: 'markRead' }, { type: 'archive' }]);
    return 'silenced';
  }

  const verdict = steps.junk || steps.screener ? junkVerdict(sender, ctx.junk) : 'none';
  if (steps.junk && (verdict === 'blocked' || verdict === 'notSafeListed')) {
    return act ? outcomeOf(message, junkAction(ctx)) : 'removed';
  }

  if (steps.screener && ctx.screenerEnabled && verdict !== 'safe' && sender && !ctx.knownSenders.has(sender)) {
    if (!act) return 'silenced';
    useSenderScreenerStore.getState().enqueue(
      { address: sender, name: message.fromName },
      { id: message.id, folderId: message.folderId, accountId: message.accountId, subject: message.subject, date: message.date }
    );
    return 'silenced';
  }

  if (steps.rules) {
    const actions = actionsFor(ctx.rules, message)
      .flatMap((m) => m.actions)
      .filter((a) => !SERVER_ONLY_ACTIONS.has(a.type));
    if (actions.length) {
      if (!act) return actions.some((a) => REMOVING_ACTIONS.has(a.type)) ? 'removed' : 'changed';
      return (await runFilterActions(message, actions)) ? 'removed' : 'changed';
    }
  }
  return 'kept';
}
