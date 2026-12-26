'use client';

import React from 'react';
import { History, Search, Trash2 } from '@/components/ui/icons';
import {
  SETTINGS_BUTTON_CLASS,
  SettingsCard,
  SettingsChoiceGrid,
  SettingsField,
  SettingsPage,
  SettingsToggle,
} from '@/components/settings/ui';
import { useSettingsDraft } from '@/hooks/settings/useSettingsDraft';
import { useSearchHistoryStore } from '@/stores/useSearchHistoryStore';
import { useToastStore } from '@/stores/useToastStore';

const KEYS = ['searchScope', 'includeDeletedInSearch', 'saveSearchHistory'] as const;

const SCOPE_OPTIONS = [
  { value: 'all_folders', label: 'All folders', description: 'Every folder of the account is searched.' },
  { value: 'current_folder', label: 'Current folder', description: 'Only the folder you are viewing.' },
] as const;

export function SearchSettingsView() {
  const { draft, setField, isDirty, save, discard } = useSettingsDraft(KEYS, 'Search settings saved');
  const entries = useSearchHistoryStore((s) => s.entries);
  const clearHistory = useSearchHistoryStore((s) => s.clear);
  const addToast = useToastStore((s) => s.addToast);

  const handleClear = () => {
    clearHistory();
    addToast({ title: 'Search history cleared', description: 'Recent searches were removed from this device.', type: 'info' });
  };

  return (
    <SettingsPage
      title="Search"
      description="Where the search bar looks and whether recent searches are remembered."
      onSave={save}
      onDiscard={discard}
      isDirty={isDirty}
    >
      <SettingsCard title="Search scope" icon={Search}>
        <SettingsField label="Search in" stacked>
          <SettingsChoiceGrid
            options={SCOPE_OPTIONS}
            value={draft.searchScope}
            onSelect={(value) => setField('searchScope', value)}
          />
        </SettingsField>
        <SettingsToggle
          label="Include Deleted Items"
          description="Also search the Trash folder when searching all folders."
          checked={draft.includeDeletedInSearch}
          disabled={draft.searchScope === 'current_folder'}
          onChange={(checked) => setField('includeDeletedInSearch', checked)}
        />
      </SettingsCard>

      <SettingsCard title="Search history" icon={History}>
        <SettingsToggle
          label="Keep search history"
          description="Searches you run are offered as suggestions in the search drop-down."
          checked={draft.saveSearchHistory}
          onChange={(checked) => setField('saveSearchHistory', checked)}
        />
        <SettingsField
          label="Saved searches on this device"
          description={entries.length ? `${entries.length} recent ${entries.length === 1 ? 'search' : 'searches'}` : 'Nothing saved'}
        >
          <button type="button" onClick={handleClear} disabled={!entries.length} className={SETTINGS_BUTTON_CLASS}>
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear history</span>
          </button>
        </SettingsField>
        {entries.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {entries.map((entry) => (
              <span
                key={entry}
                className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-[0.6875rem] text-neutral-600 dark:text-neutral-300 font-mono"
              >
                {entry}
              </span>
            ))}
          </div>
        )}
      </SettingsCard>
    </SettingsPage>
  );
}
