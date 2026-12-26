'use client';

import React, { useState } from 'react';
import { Code2 } from 'lucide-react';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useToastStore } from '@/stores/useToastStore';
import { CUSTOM_CSS_MAX_LENGTH, sanitizeCustomCss } from '@/lib/themes';
import { cn } from '@/lib/utils';

/** Stable hooks components expose for styling; see themes.css. */
const HOOKS = [
  '[data-ui="header"]',
  '[data-ui="search"]',
  '[data-ui="rail"]',
  '[data-ui="rail-item"]',
  '[data-ui="sidebar"]',
  '[data-ui="folder-item"]',
  '[data-ui="new-mail-btn"]',
  '[data-ui="command-bar"]',
  '[data-ui="mail-list-header"]',
  '[data-ui="mail-row"]',
  '[data-ui="filter-pill"]',
  '[data-active="true"]',
];

const SNIPPETS: readonly { label: string; css: string }[] = [
  {
    label: 'Bigger mail rows',
    css: '[data-ui="mail-row"] { padding-block: 0.75rem; }',
  },
  {
    label: 'Accent header',
    css: '[data-ui="header"] { background: var(--accent) !important; }',
  },
  {
    label: 'Hide search bar',
    css: '[data-ui="search"] { display: none; }',
  },
  {
    label: 'Change tokens',
    css: 'html { --r-card: 20px; --accent-soft: rgba(255, 140, 0, 0.18); }',
  },
];

export function CustomCssCard() {
  const customCss = useGeneralSettingsStore((s) => s.customCss || '');
  const updateSettings = useGeneralSettingsStore((s) => s.updateSettings);
  const addToast = useToastStore((s) => s.addToast);
  const [draft, setDraft] = useState(customCss);

  const isDirty = draft !== customCss;
  const tooLong = draft.length > CUSTOM_CSS_MAX_LENGTH;

  const apply = () => {
    updateSettings({ customCss: sanitizeCustomCss(draft) });
    addToast({ title: 'Custom CSS applied', description: 'Your styles are live across AirSend.', type: 'success' });
  };

  const clear = () => {
    setDraft('');
    updateSettings({ customCss: '' });
  };

  return (
    <div className="space-y-3">
      <div>
        <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs flex items-center gap-1.5">
          <Code2 className="w-3.5 h-3.5 text-[#0078d4]" />
          <span>Custom CSS</span>
        </h3>
        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
          Your own rules, loaded after every theme and style. Theme tokens like <code>--accent</code>, <code>--bg-surface</code>,{' '}
          <code>--font-ui</code> and <code>--r-card</code> can be overridden on <code>html</code>.
        </p>
      </div>

      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !tooLong) apply();
        }}
        spellCheck={false}
        rows={8}
        placeholder={'/* Example */\n[data-ui="mail-row"][data-active="true"] {\n  box-shadow: inset 4px 0 0 var(--accent);\n}'}
        className={cn(
          'w-full p-2.5 rounded-md border bg-white dark:bg-[#141414] font-mono text-[11px] leading-relaxed text-neutral-800 dark:text-neutral-200 focus:outline-none resize-y',
          tooLong ? 'border-red-500' : 'border-neutral-300 dark:border-neutral-700 focus:border-[#0078d4]'
        )}
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={apply}
          disabled={!isDirty || tooLong}
          className="h-8 px-3 rounded-md bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Apply CSS
        </button>
        <button
          type="button"
          onClick={clear}
          disabled={!draft && !customCss}
          className="h-8 px-3 rounded-md border border-neutral-300 dark:border-neutral-700 text-xs font-medium cursor-pointer disabled:opacity-50"
        >
          Clear
        </button>
        <span className={cn('text-[10px] ml-auto', tooLong ? 'text-red-500' : 'text-neutral-500')}>
          {draft.length.toLocaleString()} / {CUSTOM_CSS_MAX_LENGTH.toLocaleString()} · Ctrl+Enter to apply
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SNIPPETS.map((s) => (
          <button
            type="button"
            key={s.label}
            onClick={() => setDraft((d) => (d.trim() ? `${d.trimEnd()}\n\n${s.css}` : s.css))}
            className="text-[10px] px-2 py-1 rounded-full border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:border-[#0078d4] cursor-pointer"
          >
            + {s.label}
          </button>
        ))}
      </div>

      <details className="text-[11px] text-neutral-500 dark:text-neutral-400">
        <summary className="cursor-pointer select-none">Available selectors</summary>
        <div className="flex flex-wrap gap-1 mt-2">
          {HOOKS.map((h) => (
            <code key={h} className="px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-[10px]">
              {h}
            </code>
          ))}
        </div>
      </details>
    </div>
  );
}
