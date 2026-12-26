'use client';

import React from 'react';
import { Play, ShieldAlert, ShieldCheck, SlidersHorizontal } from '@/components/ui/icons';
import {
  SETTINGS_BUTTON_CLASS,
  SettingsCard,
  SettingsChoiceGrid,
  SettingsField,
  SettingsPage,
  SettingsToggle,
} from '@/components/settings/ui';
import { useRunFiltersNow } from '@/hooks/settings/useRunFiltersNow';
import { useFilterRunsWhere } from '@/hooks/useFilterRunsWhere';
import { useJunkFilterStore } from '@/stores/useJunkFilterStore';
import { ScreenerCard } from './ScreenerCard';
import { SenderListCard } from './SenderListCard';

const JUNK_STEPS = { junk: true } as const;

const BLOCKED_ACTION_OPTIONS = [
  { value: 'junk', label: 'Move to Junk', description: 'You can still review it in the Junk folder.' },
  { value: 'delete', label: 'Move to Deleted Items', description: 'Goes straight to Trash.' },
] as const;

/** Spam & junk filtering: blocked / safe senders and what happens to their mail. Changes apply at once. */
export function JunkSettingsView() {
  const junk = useJunkFilterStore();
  const { run, isRunning } = useRunFiltersNow(JUNK_STEPS, 'Junk filter');
  const canRun = junk.blockedSenders.length > 0 || junk.safeSendersOnly;
  const runsWhere = useFilterRunsWhere();

  return (
    <SettingsPage
      title="Spam and junk"
      description={`Your mail server filters spam first. These lists let you block or trust senders yourself; they apply to new Inbox mail ${runsWhere}.`}
      actions={
        <button type="button" onClick={() => void run()} disabled={isRunning || !canRun} className={SETTINGS_BUTTON_CLASS}>
          <Play className="w-3.5 h-3.5" />
          <span>{isRunning ? 'Applying…' : 'Apply to Inbox now'}</span>
        </button>
      }
    >
      <SettingsCard title="Filtering" icon={SlidersHorizontal}>
        <SettingsField label="Mail from blocked senders" stacked>
          <SettingsChoiceGrid
            options={BLOCKED_ACTION_OPTIONS}
            value={junk.blockedAction}
            onSelect={(blockedAction) => junk.update({ blockedAction })}
          />
        </SettingsField>
        <SettingsToggle
          label="Only accept mail from safe senders"
          description="Everything else goes to Junk (or Deleted Items). Use with care."
          checked={junk.safeSendersOnly}
          onChange={(safeSendersOnly) => junk.update({ safeSendersOnly })}
        />
      </SettingsCard>

      <SenderListCard
        title="Blocked senders and domains"
        description="Mail from these addresses or domains is moved out of the Inbox when it arrives."
        icon={ShieldAlert}
        tone="danger"
        entries={junk.blockedSenders}
        placeholder="spammer@example.com or @example.com"
        addLabel="Block"
        onAdd={junk.addBlocked}
        onRemove={junk.removeBlocked}
      />

      <SenderListCard
        title="Safe senders and domains"
        description="Mail from these senders is never junked or screened, even if they are also blocked."
        icon={ShieldCheck}
        tone="safe"
        entries={junk.safeSenders}
        placeholder="colleague@example.com or @company.com"
        addLabel="Add"
        onAdd={junk.addSafe}
        onRemove={junk.removeSafe}
      >
        <SettingsToggle
          label="Trust my contacts"
          description="Everyone saved in People counts as a safe sender."
          checked={junk.trustContacts}
          onChange={(trustContacts) => junk.update({ trustContacts })}
        />
      </SenderListCard>

      <ScreenerCard />
    </SettingsPage>
  );
}
