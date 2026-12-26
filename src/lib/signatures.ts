import { useMailMetaStore, type RichSignature } from '@/stores/useMailMetaStore';
import { sanitizeEmailHtml } from '@/lib/sanitizeHtml';

export type SignatureUse = 'new' | 'reply';

/**
 * The signature an account should add automatically: to new messages, or to
 * replies and forwards. Null when the user chose "(none)".
 */
export function resolveDefaultSignature(accountId: string, use: SignatureUse): RichSignature | null {
  const { signatures, defaultNewSigByAccount, defaultReplySigByAccount } = useMailMetaStore.getState();
  const id = (use === 'new' ? defaultNewSigByAccount : defaultReplySigByAccount)[accountId];
  return signatures.find((s) => s.id === id) ?? null;
}

/** Signature HTML safe to store and insert; remote logos are kept. */
export const cleanSignatureHtml = (html: string): string => sanitizeEmailHtml(html, { allowExternalImages: true });

export function newSignature(name: string, ownerName: string, accountId: string): RichSignature {
  const text = ['Best regards,', ownerName].filter(Boolean).join('\n');
  return {
    id: `sig-${Date.now()}`,
    name,
    html: text.replace(/\n/g, '<br>'),
    text,
    accountId,
  };
}

/** Only http(s) links and images may be inserted from the toolbar. */
export const isWebUrl = (value: string): boolean => /^https?:\/\/\S+$/i.test(value.trim());
