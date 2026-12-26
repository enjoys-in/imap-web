import { getDefaultPerAccountSettings } from '@/lib/accountSettingsDefaults';
import { useAccountSettingsStore } from '@/stores/useAccountSettingsStore';
import { useMailStore } from '@/stores/useMailStore';
import { useGeneralSettingsStore } from '@/stores/useGeneralSettingsStore';
import { useMailMetaStore, type RichSignature } from '@/stores/useMailMetaStore';
import { cleanSignatureHtml, resolveDefaultSignature, type SignatureUse } from '@/lib/signatures';
import { textToHtml } from './htmlText';
import type { AccountCompositionSettings } from '@/types/perAccountSettings';

/**
 * The compose settings that apply right now: the selected account's
 * Composition tab, plus the signature from Settings > Compose.
 */

export const DEFAULT_COMPOSITION: AccountCompositionSettings = getDefaultPerAccountSettings('').composition;

export function getComposePreferences(accountId = useMailStore.getState().selectedAccountId): AccountCompositionSettings {
  return useAccountSettingsStore.getState().settingsByAccount[accountId]?.composition ?? DEFAULT_COMPOSITION;
}

export function useComposePreferences(): AccountCompositionSettings {
  const accountId = useMailStore((s) => s.selectedAccountId);
  return useAccountSettingsStore((s) => s.settingsByAccount[accountId]?.composition ?? DEFAULT_COMPOSITION);
}

/** A stored signature as plain text (menu previews, plain-text fallbacks). */
export function signatureText(sig: Pick<RichSignature, 'text' | 'html'>): string {
  if (sig.text?.trim()) return sig.text.trim();
  return sig.html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** A stored signature as HTML for the rich editor: its HTML version, else its text. */
export function signatureHtml(sig: Pick<RichSignature, 'text' | 'html'>): string {
  const html = sig.html?.trim() ? cleanSignatureHtml(sig.html).trim() : '';
  return html || textToHtml(sig.text?.trim() ?? '');
}

/**
 * The signature added automatically, as HTML: the account's default for new
 * mail or for replies/forwards (Accounts > Signatures). Accounts that never
 * picked a default fall back to the (plain-text) signature in Settings > Compose.
 */
export function getAutoSignature(accountId: string, use: SignatureUse): string {
  const meta = useMailMetaStore.getState();
  const defaults = use === 'new' ? meta.defaultNewSigByAccount : meta.defaultReplySigByAccount;
  if (accountId && Object.prototype.hasOwnProperty.call(defaults, accountId)) {
    const sig = resolveDefaultSignature(accountId, use);
    return sig ? signatureHtml(sig) : '';
  }
  return textToHtml(useGeneralSettingsStore.getState().emailSignature.trim());
}

/** Who is writing, set from the session so non-React code (the compose store) can use it. */
export interface ComposeIdentity {
  name: string;
  email: string;
}

let identity: ComposeIdentity = { name: '', email: '' };

export function setComposeIdentity(next: ComposeIdentity): void {
  identity = next;
}

export function getComposeIdentity(): ComposeIdentity {
  return identity;
}

/** Splits an address list on commas/semicolons and drops blanks. */
export function splitAddresses(value: string | undefined | null): string[] {
  return (value ?? '')
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

const bareAddress = (entry: string): string => (/<([^>]+)>/.exec(entry)?.[1] ?? entry).trim().toLowerCase();

/** Joins address lists, keeping the first copy of each address. */
export function mergeAddresses(...lists: (string | undefined | null)[]): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of lists.flatMap(splitAddresses)) {
    const key = bareAddress(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(entry);
  }
  return out.join(', ');
}

export { bareAddress };
