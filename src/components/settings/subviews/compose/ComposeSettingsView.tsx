'use client';

import React from 'react';
import Link from 'next/link';
import { LogOut, MessagesSquare, PenLine, Undo2, UserCog } from '@/components/ui/icons';
import {
  SETTINGS_BUTTON_CLASS,
  SETTINGS_INPUT_CLASS,
  SettingsCard,
  SettingsChoiceGrid,
  SettingsField,
  SettingsPage,
  SettingsToggle,
} from '@/components/settings/ui';
import { useSettingsDraft } from '@/hooks/settings/useSettingsDraft';
import { cn } from '@/lib/utils';

const KEYS = ['emailSignature', 'emailThreading', 'undoSendDelaySeconds', 'emptyDeletedOnLogout'] as const;

const UNDO_OPTIONS = [
  { value: '0', label: 'Off', description: 'Send immediately' },
  { value: '5', label: '5 seconds' },
  { value: '10', label: '10 seconds' },
  { value: '20', label: '20 seconds' },
  { value: '30', label: '30 seconds' },
] as const;

export function ComposeSettingsView() {
  const { draft, setField, isDirty, save, discard } = useSettingsDraft(KEYS, 'Compose settings saved');

  return (
    <SettingsPage
      title="Compose and reply"
      description="Your signature, conversations, undo send and what happens when you sign out."
      onSave={save}
      onDiscard={discard}
      isDirty={isDirty}
    >
      <SettingsCard
        title="Signature"
        icon={PenLine}
        description="Added to new messages, and to replies and forwards if the account allows it."
        actions={
          <Link href="/settings/accounts/signatures" className={SETTINGS_BUTTON_CLASS}>
            Manage signatures
          </Link>
        }
      >
        <textarea
          rows={4}
          value={draft.emailSignature}
          onChange={(e) => setField('emailSignature', e.target.value)}
          placeholder="Your name, title and contact details"
          className={cn(SETTINGS_INPUT_CLASS, 'w-full h-auto py-2 leading-relaxed')}
        />
      </SettingsCard>

      <SettingsCard title="Conversations" icon={MessagesSquare}>
        <SettingsToggle
          label="Group messages into conversations"
          description="Replies are shown together with the message they answer."
          checked={draft.emailThreading}
          onChange={(checked) => setField('emailThreading', checked)}
        />
      </SettingsCard>

      <SettingsCard
        title="Undo send"
        icon={Undo2}
        description="After you press Send, the message waits this long so you can take it back."
      >
        <SettingsChoiceGrid
          columns={3}
          options={UNDO_OPTIONS}
          value={String(draft.undoSendDelaySeconds) as (typeof UNDO_OPTIONS)[number]['value']}
          onSelect={(value) => setField('undoSendDelaySeconds', Number(value))}
        />
      </SettingsCard>

      <SettingsCard title="Signing out" icon={LogOut}>
        <SettingsToggle
          label="Empty Deleted Items when I sign out"
          description="Messages in Trash are permanently deleted from the server as you sign out."
          checked={draft.emptyDeletedOnLogout}
          onChange={(checked) => setField('emptyDeletedOnLogout', checked)}
        />
      </SettingsCard>

      <SettingsCard title="Per-account options" icon={UserCog}>
        <SettingsField
          label="Auto-save, always Cc/Bcc, HTML format, quoting and more"
          description="These are set for each account under Accounts → Configure → Composition."
        >
          <Link href="/settings/accounts" className={SETTINGS_BUTTON_CLASS}>
            Open accounts
          </Link>
        </SettingsField>
      </SettingsCard>
    </SettingsPage>
  );
}
