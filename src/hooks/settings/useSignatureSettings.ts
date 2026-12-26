'use client';

import { useCallback } from 'react';
import { useMailMetaStore, type RichSignature } from '@/stores/useMailMetaStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useToastStore } from '@/stores/useToastStore';
import { cleanSignatureHtml, newSignature, resolveDefaultSignature } from '@/lib/signatures';

/**
 * Signatures and per-account defaults, saved as they change. The signed-in
 * account's default for new messages is mirrored to `emailSignature`, which
 * the compose window's "insert signature" uses.
 */
export function useSignatureSettings(accountId: string, signedInAccountId: string, ownerName: string) {
  const signatures = useMailMetaStore((s) => s.signatures);
  const defaultNew = useMailMetaStore((s) => s.defaultNewSigByAccount[accountId] ?? 'none');
  const defaultReply = useMailMetaStore((s) => s.defaultReplySigByAccount[accountId] ?? 'none');
  const addToast = useToastStore((s) => s.addToast);

  const syncComposeSignature = useCallback(() => {
    if (!signedInAccountId) return;
    const sig = resolveDefaultSignature(signedInAccountId, 'new');
    useGeneralSettingsStore.getState().updateSettings({ emailSignature: sig?.text ?? '' });
  }, [signedInAccountId]);

  const create = useCallback(
    (name: string): RichSignature => {
      const sig = newSignature(name.trim() || `Signature ${useMailMetaStore.getState().signatures.length + 1}`, ownerName, accountId);
      useMailMetaStore.getState().addSignature(sig);
      addToast({ title: 'Signature created', description: sig.name, type: 'success' });
      return sig;
    },
    [accountId, ownerName, addToast]
  );

  const update = useCallback(
    (id: string, patch: Partial<Pick<RichSignature, 'name' | 'html' | 'text'>>) => {
      useMailMetaStore.getState().updateSignature(id, patch.html !== undefined ? { ...patch, html: cleanSignatureHtml(patch.html) } : patch);
      syncComposeSignature();
    },
    [syncComposeSignature]
  );

  const remove = useCallback(
    (id: string) => {
      const meta = useMailMetaStore.getState();
      meta.deleteSignature(id);
      for (const [acc, sigId] of Object.entries(meta.defaultNewSigByAccount)) if (sigId === id) meta.setDefaultNewSig(acc, 'none');
      for (const [acc, sigId] of Object.entries(meta.defaultReplySigByAccount)) if (sigId === id) meta.setDefaultReplySig(acc, 'none');
      syncComposeSignature();
    },
    [syncComposeSignature]
  );

  const setDefault = useCallback(
    (use: 'new' | 'reply', sigId: string) => {
      const meta = useMailMetaStore.getState();
      if (use === 'new') meta.setDefaultNewSig(accountId, sigId);
      else meta.setDefaultReplySig(accountId, sigId);
      syncComposeSignature();
    },
    [accountId, syncComposeSignature]
  );

  return { signatures, defaultNew, defaultReply, create, update, remove, setDefault };
}
