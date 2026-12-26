'use client';

import React, { useState } from 'react';
import { Check, Layers, Pencil, Plus, Trash2, X } from '@/components/ui/icons';
import { SETTINGS_BUTTON_CLASS, SETTINGS_INPUT_CLASS, SettingsCard, SettingsToggle } from '@/components/settings/ui';
import { BUILT_IN_TABS, CUSTOM_TABS_MAX, TAB_LABEL_MAX, type CustomInboxTab, type InboxTabId } from '@/lib/inboxTabs';
import { useInboxWorkflowStore } from '@/stores/useInboxWorkflowStore';

const ICON_BUTTON =
  'p-1.5 rounded text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-neutral-700 cursor-pointer';

export function InboxTabsCard() {
  const customTabs = useInboxWorkflowStore((s) => s.customTabs);
  const addTab = useInboxWorkflowStore((s) => s.addTab);
  const renameTab = useInboxWorkflowStore((s) => s.renameTab);
  const deleteTab = useInboxWorkflowStore((s) => s.deleteTab);
  const showTags = useInboxWorkflowStore((s) => s.showTags);
  const setShowTags = useInboxWorkflowStore((s) => s.setShowTags);
  const isFull = customTabs.length >= CUSTOM_TABS_MAX;
  const [newLabel, setNewLabel] = useState('');
  const [editing, setEditing] = useState<CustomInboxTab | null>(null);

  const labelTaken = (label: string, exceptId?: InboxTabId) => {
    const name = label.trim().toLowerCase();
    return name === 'all mail' || [...BUILT_IN_TABS, ...customTabs].some((tab) => tab.id !== exceptId && tab.label.toLowerCase() === name);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFull || !newLabel.trim() || labelTaken(newLabel)) return;
    addTab(newLabel);
    setNewLabel('');
  };

  const saveEdit = () => {
    if (!editing || !editing.label.trim() || labelTaken(editing.label, editing.id)) return;
    renameTab(editing.id, editing.label);
    setEditing(null);
  };

  return (
    <SettingsCard
      title="Tabs"
      icon={Layers}
      description={`Built in: ${BUILT_IN_TABS.map((tab) => tab.label).join(', ')}. Add your own below.`}
    >
      <SettingsToggle
        label="Tag messages automatically"
        description="Shows a coloured Social, Promotions, Newsletters, Notifications or Receipts tag, or your own tab's name, on each message."
        checked={showTags}
        onChange={setShowTags}
      />
      <form onSubmit={handleAdd} className="flex items-center gap-2">
        <input
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          maxLength={TAB_LABEL_MAX}
          placeholder="New tab name, e.g. Work"
          aria-label="New tab name"
          className={`${SETTINGS_INPUT_CLASS} flex-1`}
        />
        <button type="submit" disabled={isFull || !newLabel.trim() || labelTaken(newLabel)} className={SETTINGS_BUTTON_CLASS}>
          <Plus className="w-3.5 h-3.5" />
          <span>Add tab</span>
        </button>
      </form>
      {labelTaken(newLabel) && <p className="text-[0.6875rem] text-red-600 dark:text-red-400">A tab with this name exists.</p>}

      {customTabs.map((tab) => {
        const draft = editing?.id === tab.id ? editing : null;
        return (
          <div key={tab.id} className="flex items-center justify-between gap-2">
            {draft ? (
              <input
                autoFocus
                value={draft.label}
                maxLength={TAB_LABEL_MAX}
                onChange={(e) => setEditing({ ...draft, label: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveEdit();
                  if (e.key === 'Escape') setEditing(null);
                }}
                aria-label="Tab name"
                className={`${SETTINGS_INPUT_CLASS} flex-1 h-7`}
              />
            ) : (
              <span className="font-semibold text-neutral-800 dark:text-neutral-200 truncate">{tab.label}</span>
            )}
            <div className="flex items-center gap-1 shrink-0">
              {draft ? (
                <>
                  <button type="button" onClick={saveEdit} aria-label="Save name" className={ICON_BUTTON}>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  </button>
                  <button type="button" onClick={() => setEditing(null)} aria-label="Cancel" className={ICON_BUTTON}>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setEditing(tab)} aria-label={`Rename ${tab.label}`} className={ICON_BUTTON}>
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => deleteTab(tab.id)}
                title="Delete this tab and its sender rules"
                aria-label={`Delete ${tab.label} and its sender rules`}
                className={`${ICON_BUTTON} hover:text-red-500`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </SettingsCard>
  );
}
