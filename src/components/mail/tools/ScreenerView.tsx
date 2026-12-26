'use client';

import React from 'react';
import Link from 'next/link';
import { Ban, Inbox, Newspaper, UserRoundSearch } from '@/components/ui/icons';
import { formatDistanceToNow } from 'date-fns';
import { useSenderScreener } from '@/hooks/useSenderScreener';
import { useFilterRunsWhere } from '@/hooks/useFilterRunsWhere';
import { refreshScreenerFromServer } from '@/lib/mailFilters/serverSync';
import { ToolsEmptyState, ToolsRow, TOOL_BUTTON, TOOL_BUTTON_PRIMARY } from './ToolsPrimitives';

/** First-time senders held for a decision: Primary, Newsletters, or Block. */
export function ScreenerView() {
  const { enabled, setEnabled, queue, allow, routeToNewsletters, block } = useSenderScreener();
  const runsWhere = useFilterRunsWhere();

  // Senders the server held since the queue was last loaded.
  React.useEffect(() => {
    void refreshScreenerFromServer();
  }, []);

  if (!enabled) {
    return (
      <div className="py-10 flex flex-col items-center text-center gap-3">
        <UserRoundSearch className="w-8 h-8 text-neutral-300 dark:text-neutral-600" />
        <p className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">The sender screener is off</p>
        <p className="text-[0.6875rem] text-neutral-500 max-w-sm">
          When on, mail from people you&rsquo;ve never exchanged email with is held here (silently, without notifications) until you decide.
        </p>
        <button type="button" className={TOOL_BUTTON_PRIMARY} onClick={() => setEnabled(true)}>
          Turn on screener
        </button>
      </div>
    );
  }

  if (queue.length === 0) {
    return <ToolsEmptyState icon={UserRoundSearch} title="No new senders to screen" hint="First-time senders will wait here for your decision." />;
  }

  return (
    <div className="space-y-2">
      <p className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400">
        Screener runs {runsWhere}. Manage it in{' '}
        <Link href="/settings/mail/junk" className="text-accent-fg hover:underline">
          Settings → Junk
        </Link>
        .
      </p>
      {queue.map((sender) => (
        <ToolsRow
          key={sender.address}
          title={sender.name || sender.address}
          subtitle={sender.address}
          meta={
            <>
              <span>{sender.messages.length} held</span>
              <span>First seen {formatDistanceToNow(new Date(sender.firstSeenAt), { addSuffix: true })}</span>
              {sender.messages[0] && <span className="truncate max-w-64">“{sender.messages[0].subject}”</span>}
            </>
          }
          actions={
            <>
              <button type="button" className={TOOL_BUTTON_PRIMARY} onClick={() => allow(sender.address)}>
                <Inbox className="w-3.5 h-3.5" />
                <span>Primary</span>
              </button>
              <button type="button" className={TOOL_BUTTON} onClick={() => routeToNewsletters(sender.address)}>
                <Newspaper className="w-3.5 h-3.5" />
                <span>Newsletters</span>
              </button>
              <button type="button" className={`${TOOL_BUTTON} text-red-600 dark:text-red-400`} onClick={() => void block(sender.address)}>
                <Ban className="w-3.5 h-3.5" />
                <span>Block</span>
              </button>
            </>
          }
        />
      ))}
    </div>
  );
}
