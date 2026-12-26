'use client';

import React from 'react';
import { Sparkles } from 'lucide-react';
import { useAiSettingsStore } from '@/stores/useAiSettingsStore';

export function AiAssistSettingsCard() {
  const enabled = useAiSettingsStore((s) => s.enabled);
  const baseUrl = useAiSettingsStore((s) => s.baseUrl);
  const apiKey = useAiSettingsStore((s) => s.apiKey);
  const model = useAiSettingsStore((s) => s.model);
  const update = useAiSettingsStore((s) => s.update);

  return (
    <div className="space-y-4 p-5 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#1c1c1c] shadow-xs text-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-500" />
          <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
            Optional AI Assist (Bring Your Own Key)
          </h3>
        </div>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => update({ enabled: e.target.checked })}
          className="w-4 h-4 accent-[#0078d4] cursor-pointer"
        />
      </div>

      <p className="text-[11px] text-neutral-500">
        Connect any OpenAI-compatible API endpoint (OpenAI, OpenRouter, Ollama, Groq) for AI thread summaries and translation. Keys stay strictly in your browser&apos;s localStorage.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-neutral-500 mb-1">API Base URL</label>
          <input
            type="url"
            value={baseUrl}
            onChange={(e) => update({ baseUrl: e.target.value })}
            placeholder="https://api.openai.com/v1"
            className="w-full h-8 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] font-mono text-[11px]"
          />
        </div>
        <div>
          <label className="block text-neutral-500 mb-1">Model</label>
          <input
            type="text"
            value={model}
            onChange={(e) => update({ model: e.target.value })}
            placeholder="gpt-4o-mini"
            className="w-full h-8 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] font-mono text-[11px]"
          />
        </div>
      </div>

      <div>
        <label className="block text-neutral-500 mb-1">API Key</label>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => update({ apiKey: e.target.value })}
          placeholder="sk-..."
          className="w-full h-8 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] font-mono text-[11px]"
        />
      </div>
    </div>
  );
}
