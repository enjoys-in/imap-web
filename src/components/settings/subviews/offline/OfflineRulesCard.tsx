'use client';

import React, { useMemo } from 'react';
import { CloudOff } from '@/components/ui/icons';
import { SettingsCard, SettingsField, SettingsSelect, SettingsToggle } from '@/components/settings/ui';
import { useAccounts } from '@/hooks/useEmailsQuery';
import {
  OFFLINE_DAY_OPTIONS,
  OFFLINE_FOLDER_OPTIONS,
  normalizeFolderScope,
  normalizeOfflineDays,
} from '@/lib/offline/offlinePolicy';
import type { GeneralSettingsState } from '@/stores/useGeneralSettingsStore';
import type { OFFLINE_KEYS } from '@/hooks/settings/useOfflineSettings';

type OfflineKey = (typeof OFFLINE_KEYS)[number];
type OfflineDraft = Pick<GeneralSettingsState, OfflineKey>;

interface OfflineRulesCardProps {
  draft: OfflineDraft;
  setField: <F extends OfflineKey>(key: F, value: OfflineDraft[F]) => void;
}

export function OfflineRulesCard({ draft, setField }: OfflineRulesCardProps) {
  const { data: accounts } = useAccounts();
  const accountOptions = useMemo(
    () => [{ value: '', label: 'All accounts' }, ...(accounts ?? []).map((a) => ({ value: a.email, label: a.email }))],
    [accounts]
  );
  const enabled = draft.allowOfflineAccess;

  return (
    <SettingsCard title="Offline access" icon={CloudOff}>
      <SettingsToggle
        label="Keep mail on this device"
        description="Saves the message list, opened messages and the app itself so AirSend works without a connection. Off: nothing from your mailbox outlives the session — it is wiped when AirSend next starts."
        checked={enabled}
        onChange={(v) => setField('allowOfflineAccess', v)}
      />
      {enabled && (
        <>
          <SettingsField label="Account" description="Mail from other accounts is cached only while you use it.">
            <SettingsSelect
              value={draft.offlineAccount}
              options={accountOptions}
              onChange={(v) => setField('offlineAccount', v)}
            />
          </SettingsField>
          <SettingsField label="Folders to keep" description="Messages in other folders are removed from the device cache.">
            <SettingsSelect
              value={normalizeFolderScope(draft.offlineFoldersToSave)}
              options={OFFLINE_FOLDER_OPTIONS}
              onChange={(v) => setField('offlineFoldersToSave', v)}
            />
          </SettingsField>
          <SettingsField label="Days of mail to keep" description="Older messages are dropped; more days use more space.">
            <SettingsSelect
              value={normalizeOfflineDays(draft.offlineDaysToSave)}
              options={OFFLINE_DAY_OPTIONS}
              onChange={(v) => setField('offlineDaysToSave', v)}
            />
          </SettingsField>
          <SettingsToggle
            label="Include attachments"
            description="Keeps a copy of attachments you open so they open offline too, within the same number of days."
            checked={draft.offlineIncludeAttachments}
            onChange={(v) => setField('offlineIncludeAttachments', v)}
          />
          <SettingsToggle
            label="Sync in the background"
            description="Keeps syncing while AirSend is in a background tab; as an installed app it also wakes periodically to refresh. Off: syncs only while AirSend is on screen."
            checked={draft.offlineBackgroundSync}
            onChange={(v) => setField('offlineBackgroundSync', v)}
          />
        </>
      )}
    </SettingsCard>
  );
}
