'use client';

import React, { useState } from 'react';
import { BellRing, Check, Database, Layout, KeyRound, PenTool, X } from '@/components/ui/icons';
import type { Account } from '@/types';
import type { PerAccountSettings } from '@/types/perAccountSettings';
import { useAccountSettingsStore } from '@/stores/useAccountSettingsStore';
import { useToastStore } from '@/stores/useToastStore';
import { cn } from '@/lib/utils';
import { AccountIncomingMailTab } from './account-tabs/AccountIncomingMailTab';
import { AccountAppearanceTab } from './account-tabs/AccountAppearanceTab';
import { AccountCompositionTab } from './account-tabs/AccountCompositionTab';
import { AccountSyncQuotaTab } from './account-tabs/AccountSyncQuotaTab';
import { RepairAccountPanel } from './RepairAccountPanel';
import { SmtpSetupBanner } from './SmtpSetupBanner';

type TabId = 'incoming' | 'appearance' | 'composition' | 'sync' | 'repair';
type Category = Exclude<keyof PerAccountSettings, 'accountId'>;

const TABS = [
  { id: 'incoming' as const, label: 'New mail alerts', icon: BellRing },
  { id: 'appearance' as const, label: 'Message list', icon: Layout },
  { id: 'composition' as const, label: 'Composition', icon: PenTool },
  { id: 'sync' as const, label: 'Sync & storage', icon: Database },
];

interface ConfigureAccountModalProps {
  /** Mount with `key={account.id}` so the draft starts from that account's settings. */
  account: Account;
  onClose: () => void;
}

/** Per-account preferences, edited as a draft and saved together. */
export function ConfigureAccountModal({ account, onClose }: ConfigureAccountModalProps) {
  const addToast = useToastStore((s) => s.addToast);
  const saveFullSettings = useAccountSettingsStore((s) => s.saveFullSettings);
  const [activeTab, setActiveTab] = useState<TabId>(account.requiresSignIn ? 'repair' : 'incoming');
  const [draft, setDraft] = useState<PerAccountSettings>(() =>
    useAccountSettingsStore.getState().getSettings(account.id)
  );

  const patch = <K extends Category>(category: K) => (updates: Partial<PerAccountSettings[K]>) =>
    setDraft((prev) => ({ ...prev, [category]: { ...prev[category], ...updates } }));

  const handleSave = () => {
    saveFullSettings(account.id, draft);
    addToast({ title: 'Preferences saved', description: `Settings updated for ${account.email}.`, type: 'success' });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Settings for ${account.email}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div className="bg-white dark:bg-surface border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col h-[90vh] max-h-[760px] text-xs text-neutral-800 dark:text-neutral-200">
        <header className="p-3.5 px-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0 bg-neutral-50/70 dark:bg-neutral-800/40">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 truncate">
              Account settings: <span className="font-mono text-accent-fg text-xs">{account.email}</span>
            </h3>
            <span className="text-[0.6875rem] text-neutral-500">
              {account.accountType || 'IMAP'} · {account.displayName || account.email}
            </span>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 flex flex-col sm:flex-row overflow-hidden">
          <nav className="w-full sm:w-52 p-2 bg-neutral-100/70 dark:bg-surface border-b sm:border-b-0 sm:border-r border-neutral-200 dark:border-neutral-800 flex sm:flex-col gap-1 overflow-x-auto shrink-0">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={activeTab === id ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-md font-medium text-left whitespace-nowrap cursor-pointer transition-colors',
                  activeTab === id
                    ? 'text-accent-fg font-semibold bg-accent-soft dark:text-white dark:bg-elevated'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-hover'
                )}
              >
                <Icon className={cn('w-3.5 h-3.5 shrink-0', activeTab === id ? 'text-accent-fg' : 'text-neutral-400')} />
                <span>{label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setActiveTab('repair')}
              aria-current={activeTab === 'repair' ? 'page' : undefined}
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-md font-semibold whitespace-nowrap border cursor-pointer sm:mt-auto',
                activeTab === 'repair'
                  ? 'border-accent bg-accent-soft text-accent-fg'
                  : 'border-neutral-300 dark:border-neutral-700 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-hover'
              )}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Repair account</span>
            </button>
          </nav>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {activeTab !== 'repair' && <SmtpSetupBanner account={account} onNavigate={onClose} />}
            {activeTab === 'repair' && <RepairAccountPanel account={account} onDone={onClose} />}
            {activeTab === 'incoming' && <AccountIncomingMailTab settings={draft.incoming} onChange={patch('incoming')} />}
            {activeTab === 'appearance' && <AccountAppearanceTab settings={draft.appearance} onChange={patch('appearance')} />}
            {activeTab === 'composition' && (
              <AccountCompositionTab settings={draft.composition} onChange={patch('composition')} />
            )}
            {activeTab === 'sync' && <AccountSyncQuotaTab accountId={account.id} />}
          </div>
        </div>

        <footer className="p-3 px-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-end gap-2 shrink-0 bg-neutral-50/70 dark:bg-neutral-800/40">
          <button type="button" onClick={onClose} className="h-8 px-3.5 rounded text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200 font-medium cursor-pointer">
            Cancel
          </button>
          {activeTab !== 'repair' && <button type="button" onClick={handleSave} className="h-8 px-4 bg-accent hover:bg-accent-hover text-white font-semibold rounded flex items-center gap-1.5 cursor-pointer shadow-xs">
            <Check className="w-3.5 h-3.5" />
            <span>Save preferences</span>
          </button>}
        </footer>
      </div>
    </div>
  );
}
