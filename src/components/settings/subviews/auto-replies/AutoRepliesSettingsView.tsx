'use client';

import React from 'react';
import { CalendarClock, MessageSquareReply, Users } from '@/components/ui/icons';
import { useSession } from '@/components/providers/SessionProvider';
import { useAutoRepliesDraft } from '@/hooks/settings/useAutoRepliesDraft';
import { browserTimeZoneName } from '@/lib/autoReplySchedule';
import { SettingsCard, SettingsField, SettingsPage, SettingsSelect, SettingsToggle } from '@/components/settings/ui';
import { AutoReplyScheduleFields } from './AutoReplyScheduleFields';

const RATE_OPTIONS = [
  { value: 1, label: 'Once a day' },
  { value: 3, label: 'Once every 3 days' },
  { value: 7, label: 'Once a week' },
  { value: 30, label: 'Once a month' },
] as const;

/** The preset periods, plus the saved one if it is not a preset. */
const rateOptions = (days: number) =>
  RATE_OPTIONS.some((o) => o.value === days) ? RATE_OPTIONS : [...RATE_OPTIONS, { value: days, label: `Once every ${days} days` }];

export function AutoRepliesSettingsView() {
  const { account } = useSession();
  const email = account?.email ?? '';
  const { draft, isLoading, loadError, setField, isDirty, error, isSaving, save, discard } = useAutoRepliesDraft(email);

  return (
    <SettingsPage
      title="Automatic replies"
      description={`Let people know you're away. Replies are sent by the AirSend server for ${email || 'your account'}, even when AirSend is closed.`}
      onSave={save}
      onDiscard={discard}
      isDirty={isDirty && !error && !isSaving}
    >
      {isLoading || !draft ? (
        <SettingsCard>
          {loadError ? (
            <p className="text-red-600 dark:text-red-400">Automatic replies could not be loaded: {loadError}</p>
          ) : (
            <div className="h-28 rounded bg-neutral-100 dark:bg-neutral-800/60 animate-pulse" aria-busy="true" />
          )}
        </SettingsCard>
      ) : (
        <>
          <SettingsCard>
            <SettingsToggle
              label="Send automatic replies"
              description="Answers each sender once per period. Mailing lists, bulk mail and other auto-replies are never answered."
              checked={draft.isEnabled}
              onChange={(v) => setField('isEnabled', v)}
            />
          </SettingsCard>

          <SettingsCard title="When" icon={CalendarClock} description={`Times are in ${browserTimeZoneName()}.`}>
            <SettingsToggle
              label="Only during a time period"
              checked={draft.onlyDuringPeriod}
              disabled={!draft.isEnabled}
              onChange={(v) => setField('onlyDuringPeriod', v)}
            />
            {draft.onlyDuringPeriod && (
              <AutoReplyScheduleFields
                start={draft.start}
                end={draft.end}
                disabled={!draft.isEnabled}
                onChange={(field, value) => setField(field, value)}
              />
            )}
          </SettingsCard>

          <SettingsCard title="Message" icon={MessageSquareReply}>
            <textarea
              value={draft.messageText}
              disabled={!draft.isEnabled}
              onChange={(e) => setField('messageText', e.target.value)}
              rows={7}
              placeholder="Hi, I'm out of the office until Monday with limited access to email. I'll reply when I'm back."
              className="w-full p-3 bg-white dark:bg-[#222222] border border-neutral-300 dark:border-neutral-700 rounded-md text-xs text-neutral-800 dark:text-neutral-200 focus:outline-none focus:border-[#0078d4] resize-y leading-relaxed disabled:opacity-60"
            />
            <SettingsField label="Reply to the same sender" description="How often one person can get your reply.">
              <SettingsSelect
                value={draft.rateLimitDays}
                options={rateOptions(draft.rateLimitDays)}
                disabled={!draft.isEnabled}
                onChange={(v) => setField('rateLimitDays', v)}
              />
            </SettingsField>
          </SettingsCard>

          <SettingsCard title="Who gets a reply" icon={Users}>
            <SettingsToggle
              label="Only people I've emailed before"
              description="Senders you have written to (found in your Sent folder)."
              checked={draft.onlyContacts}
              disabled={!draft.isEnabled}
              onChange={(v) => setField('onlyContacts', v)}
            />
            <SettingsToggle
              label="People outside my organization"
              description="Senders whose address is not on your email domain."
              checked={draft.replyOutsideOrg}
              disabled={!draft.isEnabled}
              onChange={(v) => setField('replyOutsideOrg', v)}
            />
          </SettingsCard>

          {error && isDirty && (
            <p role="alert" className="text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
        </>
      )}
    </SettingsPage>
  );
}
