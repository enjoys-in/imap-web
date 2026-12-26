'use client';

import React from 'react';
import { Eye, Keyboard } from '@/components/ui/icons';
import { SettingsCard, SettingsPage, SettingsToggle } from '@/components/settings/ui';
import { useSettingsDraft } from '@/hooks/settings/useSettingsDraft';
import { KeyboardShortcutsSection } from './accessibility/KeyboardShortcutsSection';

const KEYS = ['reduceMotion', 'highContrast', 'keyboardShortcuts'] as const;

export function AccessibilitySettingsView() {
  const { draft, setField, isDirty, save, discard } = useSettingsDraft(KEYS, 'Accessibility settings saved');

  return (
    <SettingsPage
      title="Accessibility"
      description="Motion, contrast and keyboard navigation."
      onSave={save}
      onDiscard={discard}
      isDirty={isDirty}
    >
      <SettingsCard title="Display" icon={Eye}>
        <SettingsToggle
          label="Reduce motion"
          description="Turns off animations and transitions across the whole app."
          checked={draft.reduceMotion}
          onChange={(v) => setField('reduceMotion', v)}
        />
        <SettingsToggle
          label="High contrast borders & focus"
          description="Stronger borders on controls and a thick accent outline around the focused element."
          checked={draft.highContrast}
          onChange={(v) => setField('highContrast', v)}
        />
      </SettingsCard>

      <SettingsCard title="Keyboard" icon={Keyboard}>
        <SettingsToggle
          label="Single-key shortcuts"
          description="Keyboard keys for navigation, triage and replies. Pick a preset or change any key below; they never fire while you type in a field. Escape always works."
          checked={draft.keyboardShortcuts}
          onChange={(v) => setField('keyboardShortcuts', v)}
        />
      </SettingsCard>

      <KeyboardShortcutsSection />
    </SettingsPage>
  );
}
