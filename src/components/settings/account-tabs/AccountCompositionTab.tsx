'use client';

import React from 'react';
import { AtSign, Keyboard, Paperclip, PenTool, Reply } from '@/components/ui/icons';
import type { AccountCompositionSettings } from '@/types/perAccountSettings';
import {
  SETTINGS_INPUT_CLASS,
  SettingsCard,
  SettingsChoiceGrid,
  SettingsField,
  SettingsSelect,
  SettingsToggle,
} from '@/components/settings/ui';
import { cn } from '@/lib/utils';

interface AccountCompositionTabProps {
  settings: AccountCompositionSettings;
  onChange: (updates: Partial<AccountCompositionSettings>) => void;
}

const AUTO_SAVE_OPTIONS: readonly { value: number; label: string }[] = [
  { value: 0, label: 'Off' },
  { value: 1, label: 'Every minute' },
  { value: 2, label: 'Every 2 minutes' },
  { value: 3, label: 'Every 3 minutes' },
  { value: 5, label: 'Every 5 minutes' },
  { value: 10, label: 'Every 10 minutes' },
];

const FORMAT_OPTIONS = [
  { value: 'both', label: 'HTML with plain-text copy', description: 'Every mail app can show the message.' },
  { value: 'html', label: 'HTML only', description: 'Smaller messages; plain-text readers see no body text.' },
] as const;

export function AccountCompositionTab({ settings, onChange }: AccountCompositionTabProps) {
  return (
    <div className="space-y-4 text-xs text-neutral-800 dark:text-neutral-200">
      <SettingsCard title="Editing" icon={PenTool} description="How the compose window behaves for this account.">
        <SettingsField label="Save drafts automatically" description="The open message is saved to Drafts on this schedule.">
          <SettingsSelect
            value={settings.autoSaveEveryMinutes}
            options={AUTO_SAVE_OPTIONS}
            onChange={(value) => onChange({ autoSaveEveryMinutes: value })}
          />
        </SettingsField>
        <SettingsToggle
          label="Check spelling as you type"
          description="Uses your browser's spell checker in the message body."
          checked={settings.enableSpellcheckAsYouType}
          onChange={(checked) => onChange({ enableSpellcheckAsYouType: checked })}
        />
        <SettingsToggle
          label="Send formatted (HTML) messages"
          description="**bold**, *italic*, lists, > quotes and [links](url) are sent as formatting. Off sends plain text as typed."
          checked={settings.composeInHtml}
          onChange={(checked) => onChange({ composeInHtml: checked })}
        />
        {settings.composeInHtml && (
          <SettingsField label="HTML sending format" stacked>
            <SettingsChoiceGrid
              options={FORMAT_OPTIONS}
              value={settings.sendingFormat}
              onSelect={(value) => onChange({ sendingFormat: value })}
            />
          </SettingsField>
        )}
      </SettingsCard>

      <SettingsCard title="Sending" icon={Keyboard}>
        <SettingsToggle
          label="Confirm before sending with Ctrl+Enter"
          description="Avoids sending by accident with the keyboard shortcut."
          checked={settings.confirmKeyboardSend}
          onChange={(checked) => onChange({ confirmKeyboardSend: checked })}
        />
        <SettingsToggle
          label="Warn about missing attachments"
          description="When the message mentions an attachment but none is attached."
          checked={settings.checkMissingAttachments}
          onChange={(checked) => onChange({ checkMissingAttachments: checked })}
        />
        {settings.checkMissingAttachments && (
          <SettingsField
            label="Also warn for these words"
            description="Comma-separated, on top of phrases like “please find attached”."
            stacked
          >
            <div className="flex items-center gap-2">
              <Paperclip className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <input
                type="text"
                value={settings.missingAttachmentKeywords}
                onChange={(e) => onChange({ missingAttachmentKeywords: e.target.value })}
                placeholder="resume, invoice, contract"
                className={cn(SETTINGS_INPUT_CLASS, 'w-full')}
              />
            </div>
          </SettingsField>
        )}
      </SettingsCard>

      <SettingsCard title="Addressing" icon={AtSign}>
        <SettingsToggle
          label="Suggest contacts from People"
          description="Recipient suggestions include your saved contacts, not only recent senders."
          checked={settings.lookInLocalAddressBooks}
          onChange={(checked) => onChange({ lookInLocalAddressBooks: checked })}
        />
        <SettingsToggle
          label="Add new recipients to People"
          description="Addresses you send to are saved as contacts if they aren't already."
          checked={settings.autoAddOutgoingToCollected}
          onChange={(checked) => onChange({ autoAddOutgoingToCollected: checked })}
        />
        <SettingsField label="Always Cc" description="Added to every new message, reply and forward.">
          <input
            type="text"
            value={settings.defaultCc}
            onChange={(e) => onChange({ defaultCc: e.target.value })}
            placeholder="cc@example.com"
            className={cn(SETTINGS_INPUT_CLASS, 'w-full sm:w-64')}
          />
        </SettingsField>
        <SettingsField label="Always Bcc">
          <input
            type="text"
            value={settings.defaultBcc}
            onChange={(e) => onChange({ defaultBcc: e.target.value })}
            placeholder="archive@example.com"
            className={cn(SETTINGS_INPUT_CLASS, 'w-full sm:w-64')}
          />
        </SettingsField>
      </SettingsCard>

      <SettingsCard title="Replies and forwards" icon={Reply}>
        <SettingsToggle
          label="Quote the original message when replying"
          checked={settings.autoQuoteOnReply}
          onChange={(checked) => onChange({ autoQuoteOnReply: checked })}
        />
        <SettingsToggle
          label="Include my signature in replies"
          checked={settings.includeSignatureForReplies}
          onChange={(checked) => onChange({ includeSignatureForReplies: checked })}
        />
        <SettingsToggle
          label="Include my signature in forwards"
          checked={settings.includeSignatureForForwards}
          onChange={(checked) => onChange({ includeSignatureForForwards: checked })}
        />
      </SettingsCard>
    </div>
  );
}
