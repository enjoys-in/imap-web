'use client';

import React, { useMemo, useState } from 'react';
import { AtSign, Plus, Trash2 } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SETTINGS_INPUT_CLASS, SettingsCard } from '@/components/settings/ui';
import { BUILT_IN_TABS, describeSenderPattern, parseSenderPatterns, type InboxTab, type InboxTabId } from '@/lib/inboxTabs';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';

interface TabSelectProps {
  tabs: readonly InboxTab[];
  value: InboxTabId;
  onChange: (tab: InboxTabId) => void;
  label: string;
}

function TabSelect({ tabs, value, onChange, label }: TabSelectProps) {
  return (
    <select
      value={value}
      onChange={(e) => {
        const next = tabs.find((tab) => tab.id === e.target.value);
        if (next) onChange(next.id);
      }}
      aria-label={label}
      className={`${SETTINGS_INPUT_CLASS} w-36 shrink-0`}
    >
      {tabs.map((tab) => (
        <option key={tab.id} value={tab.id}>
          {tab.label}
        </option>
      ))}
    </select>
  );
}

export function SenderTabRulesCard() {
  const customTabs = useInboxWorkflowStore((s) => s.customTabs);
  const rules = useInboxWorkflowStore((s) => s.senderOverrides);
  const setSenderTab = useInboxWorkflowStore((s) => s.setSenderCategory);
  const removeSenderRule = useInboxWorkflowStore((s) => s.removeSenderRule);
  const [input, setInput] = useState('');
  const [target, setTarget] = useState<InboxTabId>('social');
  const [invalid, setInvalid] = useState<string[]>([]);

  const tabs = useMemo<InboxTab[]>(() => [...BUILT_IN_TABS, ...customTabs], [customTabs]);
  const targetTab = tabs.some((tab) => tab.id === target) ? target : 'social';
  const entries = useMemo(
    () => (Object.entries(rules) as [string, InboxTabId][]).sort(([a], [b]) => a.localeCompare(b)),
    [rules]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseSenderPatterns(input);
    parsed.patterns.forEach((pattern) => setSenderTab(pattern, targetTab));
    setInvalid(parsed.invalid);
    setInput(parsed.invalid.join(', '));
  };

  return (
    <SettingsCard
      title="Senders"
      icon={AtSign}
      description="Use *@domain.com for everyone at a domain and its subdomains, or a full address for one sender. A full address wins over its domain. Facebook, Instagram, LinkedIn, X, YouTube, Reddit and similar already go to Social; add a rule to send them elsewhere."
    >
      <form onSubmit={handleAdd} className="flex flex-wrap items-center gap-2">
        <input
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setInvalid([]);
          }}
          placeholder="*@linkedin.com, friend@example.com"
          aria-label="Senders or domains"
          className={`${SETTINGS_INPUT_CLASS} flex-1 min-w-48`}
        />
        <TabSelect tabs={tabs} value={targetTab} onChange={setTarget} label="Show in tab" />
        <button type="submit" disabled={!input.trim()} className={SETTINGS_BUTTON_CLASS}>
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </form>
      {invalid.length > 0 && (
        <p role="alert" className="text-[0.6875rem] text-red-600 dark:text-red-400">
          Not a valid address or domain: {invalid.join(', ')}
        </p>
      )}

      {entries.length === 0 ? (
        <p className="text-[0.6875rem] text-neutral-500">No sender rules yet.</p>
      ) : (
        entries.map(([pattern, tab]) => {
          const name = describeSenderPattern(pattern);
          return (
            <div key={pattern} className="flex items-center justify-between gap-2">
              <span className="font-mono text-neutral-800 dark:text-neutral-200 truncate min-w-0 flex-1">{name}</span>
              <TabSelect tabs={tabs} value={tab} onChange={(next) => setSenderTab(pattern, next)} label={`Tab for ${name}`} />
              <button
                type="button"
                onClick={() => removeSenderRule(pattern)}
                aria-label={`Remove rule for ${name}`}
                className="p-1.5 rounded text-neutral-400 hover:text-red-500 hover:bg-neutral-200 dark:hover:bg-neutral-700 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })
      )}
    </SettingsCard>
  );
}
