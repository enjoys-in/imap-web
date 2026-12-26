'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BellRing, Check, Database, Layout, PenTool, Server, X } from '@/components/ui/icons';
import type { Account } from '@/types';
import type { PerAccountSettings } from '@/types/perAccountSettings';
import { useAccountSettingsStore } from '@/stores/useAccountSettingsStore';
import { useToastStore } from '@/stores/useToastStore';
import { cn } from '@/lib/utils';
import { AccountIncomingMailTab } from './account-tabs/AccountIncomingMailTab';
import { AccountAppearanceTab } from './account-tabs/AccountAppearanceTab';
import { AccountCompositionTab } from './account-tabs/AccountCompositionTab';
import { AccountSyncQuotaTab } from './account-tabs/AccountSyncQuotaTab';
import { SmtpSetupBanner } from './SmtpSetupBanner';

type TabId = 'incoming' | 'appearance' | 'composition' | 'sync';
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
  const [activeTab, setActiveTab] = useState<TabId>('incoming');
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
      <div className="bg-white dark:bg-[#1c1c1c] border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden flex flex-col h-[90vh] max-h-[760px] text-xs text-neutral-800 dark:text-neutral-200">
        <header className="p-3.5 px-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between shrink-0 bg-neutral-50/70 dark:bg-neutral-800/40">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 truncate">
              Account settings: <span className="font-mono text-[#0078d4] text-xs">{account.email}</span>
            </h3>
            <span className="text-[11px] text-neutral-500">
              {account.accountType || 'IMAP'} · {account.displayName || account.email}
            </span>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="flex-1 flex flex-col sm:flex-row overflow-hidden">
          <nav className="w-full sm:w-52 p-2 bg-neutral-100/70 dark:bg-[#161616] border-b sm:border-b-0 sm:border-r border-neutral-200 dark:border-neutral-800 flex sm:flex-col gap-1 overflow-x-auto shrink-0">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={activeTab === id ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2 px-3 py-2 rounded-md font-medium text-left whitespace-nowrap cursor-pointer transition-colors',
                  activeTab === id
                    ? 'text-[#0078d4] font-semibold bg-[#c7e0f4]/60 dark:text-white dark:bg-[#252525]'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800'
                )}
              >
                <Icon className={cn('w-3.5 h-3.5 shrink-0', activeTab === id ? 'text-[#0078d4]' : 'text-neutral-400')} />
                <span>{label}</span>
              </button>
            ))}
            <Link
              href="/settings/accounts/general"
              onClick={onClose}
              className="flex items-center gap-2 px-3 py-2 rounded-md font-medium whitespace-nowrap text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 sm:mt-auto"
            >
              <Server className="w-3.5 h-3.5 text-neutral-400" />
              <span>Server & sign-in…</span>
            </Link>
          </nav>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            <SmtpSetupBanner account={account} onNavigate={onClose} />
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
          <button type="button" onClick={handleSave} className="h-8 px-4 bg-[#0078d4] hover:bg-[#106ebe] text-white font-semibold rounded flex items-center gap-1.5 cursor-pointer shadow-xs">
            <Check className="w-3.5 h-3.5" />
            <span>Save preferences</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
