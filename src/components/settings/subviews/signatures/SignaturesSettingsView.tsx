'use client';

import React, { useState } from 'react';
import { FileSignature, Plus, Trash2 } from '@/components/ui/icons';
import { useAccounts } from '@/hooks/useEmailsQuery';
import { useSession } from '@/components/providers/SessionProvider';
import { useSignatureSettings } from '@/hooks/settings/useSignatureSettings';
import { cn } from '@/lib/utils';
import {
  SETTINGS_BUTTON_CLASS,
  SETTINGS_INPUT_CLASS,
  SettingsCard,
  SettingsField,
  SettingsPage,
  SettingsSelect,
} from '@/components/settings/ui';
import { SignatureEditor } from './SignatureEditor';
import { SignatureDefaultsCard } from './SignatureDefaultsCard';

export function SignaturesSettingsView() {
  const { data: accounts = [] } = useAccounts();
  const { account: signedIn } = useSession();
  const [pickedAccountId, setPickedAccountId] = useState('');
  const signedInId = accounts.find((a) => a.email.toLowerCase() === signedIn?.email?.toLowerCase())?.id ?? accounts[0]?.id ?? '';
  const account = accounts.find((a) => a.id === pickedAccountId) ?? accounts.find((a) => a.id === signedInId);
  const accountId = account?.id ?? '';

  const { signatures, defaultNew, defaultReply, create, update, remove, setDefault } = useSignatureSettings(
    accountId,
    signedInId,
    account?.displayName ?? ''
  );
  const [activeId, setActiveId] = useState('');
  const [newName, setNewName] = useState('');
  const active = signatures.find((s) => s.id === activeId) ?? signatures[0];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveId(create(newName).id);
    setNewName('');
  };

  return (
    <SettingsPage title="Signatures" description="Signatures are saved as you type and kept in this browser.">
      {accounts.length > 1 && (
        <SettingsCard>
          <SettingsField label="Account" description="Default signatures are chosen per account.">
            <SettingsSelect
              value={accountId}
              options={accounts.map((a) => ({ value: a.id, label: a.email }))}
              onChange={setPickedAccountId}
            />
          </SettingsField>
        </SettingsCard>
      )}

      <SettingsCard title="Your signatures" icon={FileSignature}>
        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New signature name"
            aria-label="New signature name"
            className={`${SETTINGS_INPUT_CLASS} flex-1`}
          />
          <button type="submit" className={SETTINGS_BUTTON_CLASS}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        {signatures.length === 0 ? (
          <p className="text-neutral-500">No signatures yet. Add one to start.</p>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Signatures">
              {signatures.map((sig) => (
                <button
                  key={sig.id}
                  type="button"
                  role="tab"
                  aria-selected={active?.id === sig.id}
                  onClick={() => setActiveId(sig.id)}
                  className={cn(
                    'h-7 px-3 rounded-md border font-medium cursor-pointer transition-colors',
                    active?.id === sig.id
                      ? 'border-[#0078d4] bg-[#0078d4]/10 text-[#0078d4] dark:text-white'
                      : 'border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                  )}
                >
                  {sig.name}
                </button>
              ))}
            </div>

            {active && (
              <>
                <div className="flex items-center gap-2">
                  <input
                    value={active.name}
                    onChange={(e) => update(active.id, { name: e.target.value })}
                    aria-label="Signature name"
                    className={`${SETTINGS_INPUT_CLASS} flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => remove(active.id)}
                    className={`${SETTINGS_BUTTON_CLASS} text-red-600 dark:text-red-400`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
                <SignatureEditor key={active.id} signature={active} onChange={(patch) => update(active.id, patch)} />
              </>
            )}
          </div>
        )}
      </SettingsCard>

      {accountId && (
        <SignatureDefaultsCard
          signatures={signatures}
          defaultNew={defaultNew}
          defaultReply={defaultReply}
          onChange={setDefault}
        />
      )}
    </SettingsPage>
  );
}
