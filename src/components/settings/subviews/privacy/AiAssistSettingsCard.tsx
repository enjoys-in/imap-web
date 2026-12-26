'use client';

import React from 'react';
import { Sparkles } from '@/components/ui/icons';
import { SETTINGS_INPUT_CLASS, SettingsCard, SettingsField, SettingsToggle } from '@/components/settings/ui';
import { useAiSettingsStore } from '@/stores/useAiSettingsStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { cn } from '@/lib/utils';

const FIELD_CLASS = cn(SETTINGS_INPUT_CLASS, 'w-full sm:w-72 font-mono text-[0.6875rem]');

/** Bring-your-own-key AI assist; it sends mail text to the chosen endpoint, so it needs Connected experiences. */
export function AiAssistSettingsCard() {
  const enabled = useAiSettingsStore((s) => s.enabled);
  const baseUrl = useAiSettingsStore((s) => s.baseUrl);
  const apiKey = useAiSettingsStore((s) => s.apiKey);
  const model = useAiSettingsStore((s) => s.model);
  const update = useAiSettingsStore((s) => s.update);
  const connected = useGeneralSettingsStore((s) => s.connectedServices);

  return (
    <SettingsCard
      title="AI assist (bring your own key)"
      icon={Sparkles}
      description="Thread summaries through any OpenAI-compatible endpoint (OpenAI, OpenRouter, Ollama, Groq). The key stays in this browser."
    >
      {!connected && (
        <p className="text-[0.6875rem] text-amber-700 dark:text-amber-400">
          Connected experiences are off, so AI assist makes no requests until you turn them back on.
        </p>
      )}
      <SettingsToggle
        label="Use AI assist"
        description="Adds “Summarize” to conversations once an API key is set."
        checked={enabled}
        disabled={!connected}
        onChange={(v) => update({ enabled: v })}
      />
      <SettingsField label="API base URL">
        <input
          type="url"
          value={baseUrl}
          onChange={(e) => update({ baseUrl: e.target.value })}
          placeholder="https://api.openai.com/v1"
          className={FIELD_CLASS}
        />
      </SettingsField>
      <SettingsField label="Model">
        <input
          type="text"
          value={model}
          onChange={(e) => update({ model: e.target.value })}
          placeholder="gpt-4o-mini"
          className={FIELD_CLASS}
        />
      </SettingsField>
      <SettingsField label="API key">
        <input
          type="password"
          value={apiKey}
          onChange={(e) => update({ apiKey: e.target.value })}
          placeholder="sk-..."
          autoComplete="off"
          className={FIELD_CLASS}
        />
      </SettingsField>
    </SettingsCard>
  );
}
