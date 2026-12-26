import type { MailboxChangeEventPayload } from '@/lib/api/handlers/stream';
import { emailsApi } from '@/lib/api';
import { findRegisteredFolderByPath, findRegisteredSpecialFolder } from '@/lib/folders';
import { newMessageCount } from '@/lib/liveSync';
import { readPersisted, writePersisted } from '@/lib/storage/persisted';
import { useMailStore } from '@/stores/useMailStore';
import type { MailFolder, MailMessageMetadata } from '@/types';
import { refreshCountsAfterFiltering } from './filterActions';
import { buildFilterContext, filterMessage, hasActiveFilters, type FilterSteps } from './messageFilters';

/**
 * Applies rules, junk lists, the sender screener and muted threads to new
 * Inbox mail as the live stream reports it, when the server does not
 * (see serverSync.ts; imap-api filters even with no tab open). A per-folder UID watermark makes
 * sure each message is filtered once, even across reloads.
 */

const WATERMARK_KEY = 'airsend_filter_watermarks';
const PAGE = 25;

export interface IncomingFilterResult {
  /** Every new message was moved away or silenced: no new-mail alert is needed. */
  allHandled: boolean;
}

const NONE: IncomingFilterResult = { allHandled: false };

let queue: Promise<unknown> = Promise.resolve();

function watermarks(): Record<string, number> {
  return readPersisted<Record<string, number>>(WATERMARK_KEY, {});
}

/** The messages not filtered yet; the first run only takes the ones this event announced. */
function pickNew(page: MailMessageMetadata[], folder: MailFolder, event: MailboxChangeEventPayload): MailMessageMetadata[] {
  const marks = watermarks();
  const mark = marks[folder.id];
  const announced = new Set((event.messages ?? []).map((m) => m.uid));
  const byUid = [...page].sort((a, b) => b.uid - a.uid);
  const fresh =
    mark !== undefined
      ? byUid.filter((m) => m.uid > mark)
      : byUid.filter((m, i) => announced.has(m.uid) || (!announced.size && i < newMessageCount(event)));
  const highest = byUid[0]?.uid;
  if (highest !== undefined && highest > (mark ?? -1)) writePersisted(WATERMARK_KEY, { ...marks, [folder.id]: highest });
  return fresh;
}

async function filterIncoming(event: MailboxChangeEventPayload, act: boolean): Promise<IncomingFilterResult> {
  if (newMessageCount(event) === 0) return NONE;
  const { selectedAccountId } = useMailStore.getState();
  const folder = findRegisteredFolderByPath(event.path, selectedAccountId);
  if (!folder || folder.special !== 'Inbox') return NONE;

  const page = await emailsApi.getEmailsMetadata(folder, selectedAccountId, 1, PAGE);
  const fresh = pickNew(page, folder, event);
  if (fresh.length === 0) return NONE;

  const ctx = buildFilterContext(new Set(fresh.map((m) => m.id)));
  if (!hasActiveFilters(ctx)) return NONE;

  let handled = 0;
  for (const message of fresh.reverse()) {
    const outcome = await filterMessage({ ...message, accountId: message.accountId || selectedAccountId }, ctx, undefined, act);
    if (outcome === 'removed' || outcome === 'silenced') handled += 1;
    // A sender seen once is no longer "first time" for the rest of this batch.
    if (message.fromAddress) ctx.knownSenders.add(message.fromAddress.toLowerCase());
  }
  if (handled && act) refreshCountsAfterFiltering();
  return { allHandled: handled === fresh.length };
}

/** Runs for each mailbox-change event, one at a time. Never throws. */
export function applyIncomingFilters(event: MailboxChangeEventPayload): Promise<IncomingFilterResult> {
  const run = queue.then(() => filterIncoming(event, true)).catch(() => NONE);
  queue = run;
  return run;
}

/**
 * When the server filters new mail: predicts, without acting, whether the
 * filters will move or silence every new message, so no alert is shown for
 * mail the server is about to junk, archive or hold. Never throws.
 */
export function predictIncomingFilters(event: MailboxChangeEventPayload): Promise<IncomingFilterResult> {
  const run = queue.then(() => filterIncoming(event, false)).catch(() => NONE);
  queue = run;
  return run;
}

/**
 * "Run now" from the Rules / Junk pages: applies the chosen steps to the
 * newest Inbox messages. Returns how many were moved or changed.
 */
export async function runFiltersOnInbox(steps: FilterSteps, limit = 100): Promise<{ checked: number; acted: number }> {
  const { selectedAccountId } = useMailStore.getState();
  const inbox = findRegisteredSpecialFolder('Inbox', selectedAccountId || undefined);
  if (!inbox) return { checked: 0, acted: 0 };
  const messages = await emailsApi.getEmailsMetadata(inbox, selectedAccountId, 1, limit);
  const ctx = buildFilterContext();
  let acted = 0;
  for (const message of messages) {
    const outcome = await filterMessage({ ...message, accountId: message.accountId || selectedAccountId }, ctx, steps);
    if (outcome !== 'kept') acted += 1;
  }
  if (acted) refreshCountsAfterFiltering();
  return { checked: messages.length, acted };
}
