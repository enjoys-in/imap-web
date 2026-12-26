import { useAiSettingsStore } from '@/stores/useAiSettingsStore';

export async function runAiCompletion(systemPrompt: string, userPrompt: string): Promise<string> {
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
