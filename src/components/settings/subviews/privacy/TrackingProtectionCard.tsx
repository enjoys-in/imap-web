'use client';

import React from 'react';
import { ShieldCheck, Trash2 } from '@/components/ui/icons';
import { SettingsCard, SettingsField, SettingsToggle } from '@/components/settings/ui';
import { useSecurityStore } from '@/stores/useSecurityStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

export function TrackingProtectionCard() {
  const trustedSenders = useSecurityStore((s) => s.trustedImageSenders);
  const blockTrackingPixels = useSecurityStore((s) => s.blockTrackingPixels);
  const autoImagesForContacts = useGeneralSettingsStore((s) => s.downloadInlineImages ?? true);
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const untrustSender = useSecurityStore((s) => s.untrustSender);
  const setBlockTrackingPixels = useSecurityStore((s) => s.setBlockTrackingPixels);

  return (
    <SettingsCard title="Tracking protection & remote images" icon={ShieldCheck}>
      <SettingsToggle
        label="Detect & flag tracking pixels"
        description="Scans HTML mail for 1×1 beacons and open-tracking domains before images load."
        checked={blockTrackingPixels}
        onChange={setBlockTrackingPixels}
      />
      <SettingsToggle
        label="Load remote images from my contacts"
        description="Pictures in mail from people saved in People load automatically. Everyone else's stay blocked until you allow them."
        checked={autoImagesForContacts}
        onChange={(checked) => updateSettings({ downloadInlineImages: checked })}
      />
      <SettingsField
        label={`Always load remote images from (${trustedSenders.length})`}
        description="Add senders with “Always trust sender” in a message's security banner."
        stacked
      >
        {trustedSenders.length === 0 ? (
          <p className="text-[0.6875rem] text-neutral-400">No trusted senders yet.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {trustedSenders.map((email) => (
              <span
                key={email}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-[0.6875rem]"
              >
                <span>{email}</span>
                <button
                  type="button"
                  onClick={() => untrustSender(email)}
                  aria-label={`Stop trusting ${email}`}
                  className="text-neutral-400 hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </SettingsField>
    </SettingsCard>
  );
}
