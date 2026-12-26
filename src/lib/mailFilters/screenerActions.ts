import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';
import { useJunkFilterStore } from '@/stores/useJunkFilterStore';
import { useSenderScreenerStore } from '@/stores/useSenderScreenerStore';
import { useMailStore } from '@/stores/useMailStore';
import { refreshCountsAfterFiltering, runFilterActions } from './filterActions';

/**
 * Decisions on a first-time sender held by the screener. The sender's
 * messages stay in the Inbox for Allow and Newsletters; Block moves them.
 */

/** Allow: mail from this sender belongs in Primary. */
export function allowScreenedSender(address: string): void {
  useSenderScreenerStore.getState().resolve(address);
  useInboxWorkflowStore.getState().setSenderCategory(address, 'primary');
}

/** Newsletters: this sender's mail is filed under the Newsletters tab. */
export function routeScreenedSenderToNewsletters(address: string): void {
  useSenderScreenerStore.getState().resolve(address);
  useInboxWorkflowStore.getState().setSenderCategory(address, 'newsletters');
}

/** Block: adds the sender to Blocked senders and moves their held messages (Junk or Trash, per Junk settings). */
export async function blockScreenedSender(address: string): Promise<number> {
  const entry = useSenderScreenerStore.getState().resolve(address);
  useJunkFilterStore.getState().addBlocked(address);
  if (!entry) return 0;
  const action = useJunkFilterStore.getState().blockedAction === 'delete' ? 'delete' : 'junk';
  const fallbackAccount = useMailStore.getState().selectedAccountId;
  let moved = 0;
  for (const message of entry.messages) {
    const ok = await runFilterActions({ ...message, accountId: message.accountId || fallbackAccount }, [{ type: action }]);
    if (ok) moved += 1;
  }
  if (moved) refreshCountsAfterFiltering();
  return moved;
}
