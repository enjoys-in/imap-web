'use client';

import React from 'react';
import { Ban, Check, Newspaper, UserRoundSearch } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SettingsCard, SettingsToggle } from '@/components/settings/ui';
import { useSenderScreener } from '@/hooks/useSenderScreener';
import { formatDisplayDate } from '@/lib/dateUtils';

const MAX_SHOWN = 8;

/** First-time sender screener: the switch and the senders waiting for a decision. */
export function ScreenerCard() {
  const screener = useSenderScreener();
  const shown = screener.queue.slice(0, MAX_SHOWN);

  return (
    <SettingsCard
      title="First-time sender screener"
      icon={UserRoundSearch}
      description="New mail from someone you've never heard from waits here for a decision and doesn't notify you."
    >
      <SettingsToggle
        label="Screen first-time senders"
        description="Not applied to contacts, safe senders, or people you have received mail from or written to."
        checked={screener.enabled}
        onChange={screener.setEnabled}
      />

      {screener.queue.length === 0 ? (
        <p className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400">No senders are waiting.</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((sender) => (
            <li key={sender.address} className="flex flex-wrap items-center gap-2">
              <div className="flex-1 min-w-40">
                <span className="font-semibold text-neutral-900 dark:text-neutral-100 block truncate">{sender.name}</span>
                <span className="text-[0.6875rem] text-neutral-500 dark:text-neutral-400 block truncate">
                  {sender.address} · {sender.messages.length} message{sender.messages.length === 1 ? '' : 's'} · latest{' '}
                  {formatDisplayDate(sender.messages[0]?.date ?? sender.firstSeenAt)}
                </span>
              </div>
              <button type="button" onClick={() => screener.allow(sender.address)} className={SETTINGS_BUTTON_CLASS}>
                <Check className="w-3.5 h-3.5" />
                <span>Allow</span>
              </button>
              <button type="button" onClick={() => screener.routeToNewsletters(sender.address)} className={SETTINGS_BUTTON_CLASS}>
                <Newspaper className="w-3.5 h-3.5" />
                <span>Newsletters</span>
              </button>
              <button type="button" onClick={() => void screener.block(sender.address)} className={SETTINGS_BUTTON_CLASS}>
                <Ban className="w-3.5 h-3.5 text-red-500" />
                <span>Block</span>
              </button>
            </li>
          ))}
          {screener.queue.length > MAX_SHOWN && (
            <li className="text-[0.6875rem] text-neutral-500">and {screener.queue.length - MAX_SHOWN} more…</li>
          )}
        </ul>
      )}
    </SettingsCard>
  );
}
