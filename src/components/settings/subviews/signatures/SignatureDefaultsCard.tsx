'use client';

import React from 'react';
import { Star } from '@/components/ui/icons';
import type { RichSignature } from '@/stores/useMailMetaStore';
import { SettingsCard, SettingsField, SettingsSelect } from '@/components/settings/ui';

interface SignatureDefaultsCardProps {
  signatures: RichSignature[];
  defaultNew: string;
  defaultReply: string;
  onChange: (use: 'new' | 'reply', signatureId: string) => void;
}

export function SignatureDefaultsCard({ signatures, defaultNew, defaultReply, onChange }: SignatureDefaultsCardProps) {
  const options = [{ value: 'none', label: '(none)' }, ...signatures.map((s) => ({ value: s.id, label: s.name }))];
  return (
    <SettingsCard title="Default signatures" icon={Star} description="Used for this account when you write or answer mail.">
      <SettingsField label="New messages">
        <SettingsSelect value={defaultNew} options={options} onChange={(id) => onChange('new', id)} />
      </SettingsField>
      <SettingsField label="Replies and forwards">
        <SettingsSelect value={defaultReply} options={options} onChange={(id) => onChange('reply', id)} />
      </SettingsField>
    </SettingsCard>
  );
}
