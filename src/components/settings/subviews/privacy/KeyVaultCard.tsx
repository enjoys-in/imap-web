'use client';

import React, { useState } from 'react';
import { KeyRound, Plus, Trash2 } from '@/components/ui/icons';
import { SETTINGS_INPUT_CLASS, SettingsCard } from '@/components/settings/ui';
import { computeKeyFingerprint, detectKeyType } from '@/lib/crypto/pgpVault';
import { useSecurityStore } from '@/stores/useSecurityStore';
import { useToastStore } from '@/stores/useToastStore';
import { cn } from '@/lib/utils';

/** Public keys and certificates of correspondents, fingerprinted with SHA-256 and kept in this browser. */
export function KeyVaultCard() {
  const keys = useSecurityStore((s) => s.keys);
  const addKey = useSecurityStore((s) => s.addKey);
  const deleteKey = useSecurityStore((s) => s.deleteKey);
  const addToast = useToastStore((s) => s.addToast);
  const [keyEmail, setKeyEmail] = useState('');
  const [armored, setArmored] = useState('');

  const handleImport = async () => {
    const type = detectKeyType(armored);
    if (!keyEmail.trim() || !type) {
      addToast({
        title: 'Invalid key block',
        description: 'Enter an email and paste a PEM certificate or PGP public key block.',
        type: 'error',
      });
      return;
    }
    const fingerprint = await computeKeyFingerprint(armored);
    addKey({
      id: `key-${Date.now()}`,
      email: keyEmail.trim().toLowerCase(),
      type,
      fingerprint,
      armored: armored.trim(),
      addedAt: new Date().toISOString(),
    });
    setKeyEmail('');
    setArmored('');
    addToast({ title: `${type.toUpperCase()} key stored`, description: `Fingerprint: ${fingerprint.slice(0, 19)}…`, type: 'success' });
  };

  return (
    <SettingsCard
      title="OpenPGP / S/MIME key vault"
      icon={KeyRound}
      description="Store correspondents' public keys or certificates locally to track verified contacts."
    >
      <div className="space-y-2">
        <input
          type="email"
          value={keyEmail}
          onChange={(e) => setKeyEmail(e.target.value)}
          placeholder="Contact email (e.g. alice@example.com)"
          className={cn(SETTINGS_INPUT_CLASS, 'w-full')}
        />
        <textarea
          rows={3}
          value={armored}
          onChange={(e) => setArmored(e.target.value)}
          placeholder="-----BEGIN PGP PUBLIC KEY BLOCK----- or -----BEGIN CERTIFICATE-----"
          className={cn(SETTINGS_INPUT_CLASS, 'w-full h-auto p-2 font-mono text-[0.625rem]')}
        />
        <button
          type="button"
          onClick={() => void handleImport()}
          className="h-8 px-3 rounded-md bg-accent hover:bg-accent-hover text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Import key</span>
        </button>
      </div>

      {keys.length > 0 && (
        <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg">
          {keys.map((k) => (
            <div key={k.id} className="p-2.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold truncate">{k.email}</span>
                  <span className="text-[0.625rem] uppercase px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-semibold">
                    {k.type}
                  </span>
                </div>
                <div className="font-mono text-[0.625rem] text-neutral-400 truncate mt-0.5">SHA-256: {k.fingerprint}</div>
              </div>
              <button
                type="button"
                onClick={() => deleteKey(k.id)}
                aria-label={`Delete key for ${k.email}`}
                className="p-1 text-neutral-400 hover:text-red-500 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </SettingsCard>
  );
}
