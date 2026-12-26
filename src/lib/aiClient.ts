import { useAiSettingsStore } from '@/stores/useAiSettingsStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';

/** AI assist sends mail text to a third-party endpoint, so it needs "Connected experiences" on. */
export function isAiAssistAvailable(): boolean {
  const { enabled, apiKey } = useAiSettingsStore.getState();
  return enabled && Boolean(apiKey.trim()) && useGeneralSettingsStore.getState().connectedServices;
}

export async function runAiCompletion(systemPrompt: string, userPrompt: string): Promise<string> {
  if (!useGeneralSettingsStore.getState().connectedServices) {
    throw new Error('AI assist is off because Connected experiences are turned off in Settings → General → Privacy and data.');
  }
  const { enabled, baseUrl, apiKey, model } = useAiSettingsStore.getState();
  if (!enabled || !apiKey.trim()) {
    throw new Error('Configure your AI API key in Settings → General → Privacy & data first.');
  }

  const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: model.trim() || 'gpt-4o-mini',
      temperature: 0.3,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt.slice(0, 6000) },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`AI endpoint returned HTTP ${res.status}`);
  }
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('Empty response from AI provider.');
  }
  return content.trim();
}
