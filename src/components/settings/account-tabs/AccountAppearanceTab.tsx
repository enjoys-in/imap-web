'use client';

import React from 'react';
import { ArrowDownUp, LayoutList, MessagesSquare } from '@/components/ui/icons';
import type { AccountAppearanceSettings } from '@/types/perAccountSettings';
import { SettingsCard, SettingsChoiceGrid, SettingsField, SettingsSelect } from '@/components/settings/ui';

interface AccountAppearanceTabProps {
  settings: AccountAppearanceSettings;
  onChange: (updates: Partial<AccountAppearanceSettings>) => void;
}

const ROW_CHOICES = [
  { value: '2', label: '2 lines', description: 'Sender and subject.' },
  { value: '3', label: '3 lines', description: 'Sender, subject and a preview line.' },
] as const;

const THREADING_CHOICES = [
  { value: 'threaded', label: 'Conversations', description: 'Group replies with the message they answer.' },
  { value: 'unthreaded', label: 'Individual messages', description: 'Every message on its own row.' },
] as const;

const SORT_FIELDS = [
  { value: 'date', label: 'Date' },
  { value: 'sender', label: 'Sender' },
  { value: 'subject', label: 'Subject' },
  { value: 'size', label: 'Size' },
] as const;

const SORT_ORDERS = [
  { value: 'descending', label: 'Newest / largest / Z–A first' },
  { value: 'ascending', label: 'Oldest / smallest / A–Z first' },
] as const;

export function AccountAppearanceTab({ settings, onChange }: AccountAppearanceTabProps) {
  return (
    <div className="space-y-4">
      <SettingsCard title="Message rows" icon={LayoutList} description="How tall each message is in the list.">
        <SettingsChoiceGrid
          options={ROW_CHOICES}
          value={String(settings.cardsViewRows) as '2' | '3'}
          onSelect={(rows) => onChange({ cardsViewRows: rows === '3' ? 3 : 2 })}
        />
      </SettingsCard>

      <SettingsCard
        title="Threading"
        icon={MessagesSquare}
        description="Conversations also need Conversation view switched on in the message list menu."
      >
        <SettingsChoiceGrid
          options={THREADING_CHOICES}
          value={settings.threadingMode}
          onSelect={(threadingMode) => onChange({ threadingMode })}
        />
      </SettingsCard>

      <SettingsCard
        title="Default sort"
        icon={ArrowDownUp}
        description="Applied each time you open a folder of this account. You can still re-sort from the list."
      >
        <SettingsField label="Sort by">
          <SettingsSelect
            value={settings.defaultSortBy}
            options={SORT_FIELDS}
            onChange={(defaultSortBy) => onChange({ defaultSortBy })}
          />
        </SettingsField>
        <SettingsField label="Order">
          <SettingsSelect
            value={settings.defaultSortOrder}
            options={SORT_ORDERS}
            onChange={(defaultSortOrder) => onChange({ defaultSortOrder })}
          />
        </SettingsField>
      </SettingsCard>
    </div>
  );
}
