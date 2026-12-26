'use client';

import React, { useState } from 'react';
import { ShieldCheck, KeyRound, Trash2, Plus } from 'lucide-react';
import { useSecurityStore } from '@/stores/useSecurityStore';
import { useToastStore } from '@/stores/useToastStore';
import { detectKeyType, computeKeyFingerprint } from '@/lib/crypto/pgpVault';

export function SecurityTrustCard() {
  const trustedSenders = useSecurityStore((s) => s.trustedImageSenders);
  const blockTrackingPixels = useSecurityStore((s) => s.blockTrackingPixels);
  const keys = useSecurityStore((s) => s.keys);
  const untrustSender = useSecurityStore((s) => s.untrustSender);
  const setBlockTrackingPixels = useSecurityStore((s) => s.setBlockTrackingPixels);
  const addKey = useSecurityStore((s) => s.addKey);
  const deleteKey = useSecurityStore((s) => s.deleteKey);
  const addToast = useToastStore((s) => s.addToast);

  const [keyEmail, setKeyEmail] = useState('');
  const [armored, setArmored] = useState('');

  const handleImportKey = async () => {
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
    addToast({ title: `${type.toUpperCase()} key stored`, description: `Fingerprint: ${fingerprint.slice(0, 19)}...`, type: 'success' });
  };

  return (
    <div className="space-y-5 p-5 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#1c1c1c] shadow-xs text-xs">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-[#0078d4]" />
        <h3 className="font-bold text-sm text-neutral-900 dark:text-white">
          Tracking Protection, Image Allowlist &amp; Encryption Keys
        </h3>
      </div>

      {/* Tracker Blocker Toggle */}
      <label className="flex items-center justify-between cursor-pointer pt-1">
        <div className="pr-4">
          <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
            Detect &amp; flag tracking pixels
          </span>
          <span className="text-[11px] text-neutral-500">
            Scans HTML emails for 1×1 beacons and open-tracking domains before images load.
          </span>
        </div>
        <input
          type="checkbox"
          checked={blockTrackingPixels}
          onChange={(e) => setBlockTrackingPixels(e.target.checked)}
          className="w-4 h-4 accent-[#0078d4] cursor-pointer"
        />
      </label>

      {/* Trusted Image Senders */}
      <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
        <span className="font-semibold text-neutral-900 dark:text-neutral-100 block">
          Always trust remote images from ({trustedSenders.length})
        </span>
        {trustedSenders.length === 0 ? (
          <p className="text-[11px] text-neutral-400">
            No senders trusted yet. Click &ldquo;Always trust sender&rdquo; in any email&apos;s security banner to add one.
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {trustedSenders.map((email) => (
              <span key={email} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-[11px]">
                <span>{email}</span>
                <button type="button" onClick={() => untrustSender(email)} className="text-neutral-400 hover:text-red-500 cursor-pointer">
                  <Trash2 className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* OpenPGP / S/MIME Key Vault */}
      <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-3">
        <div className="flex items-center gap-1.5">
          <KeyRound className="w-3.5 h-3.5 text-[#0078d4]" />
          <span className="font-semibold text-neutral-900 dark:text-neutral-100">
            Local OpenPGP / S/MIME Trust Vault
          </span>
        </div>
        <p className="text-[11px] text-neutral-500">
          Store public keys or PEM certificates locally with WebCrypto SHA-256 fingerprints to track verified correspondents.
        </p>

        <div className="space-y-2">
          <input
            type="email"
            value={keyEmail}
            onChange={(e) => setKeyEmail(e.target.value)}
            placeholder="Contact email (e.g. alice@example.com)"
            className="w-full h-8 px-2.5 rounded border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs"
          />
          <textarea
            rows={3}
            value={armored}
            onChange={(e) => setArmored(e.target.value)}
            placeholder="-----BEGIN PGP PUBLIC KEY BLOCK----- or -----BEGIN CERTIFICATE-----"
            className="w-full p-2 rounded border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] font-mono text-[10px]"
          />
          <button
            type="button"
            onClick={handleImportKey}
            className="h-8 px-3 rounded bg-[#0078d4] hover:bg-[#106ebe] text-white font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Import Key</span>
          </button>
        </div>

        {keys.length > 0 && (
          <div className="divide-y divide-neutral-200 dark:divide-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-lg">
            {keys.map((k) => (
              <div key={k.id} className="p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold truncate">{k.email}</span>
                    <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-semibold">
                      {k.type}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-neutral-400 truncate mt-0.5">
                    SHA-256: {k.fingerprint}
                  </div>
                </div>
                <button type="button" onClick={() => deleteKey(k.id)} className="p-1 text-neutral-400 hover:text-red-500 cursor-pointer shrink-0">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
