import type {
  AccountAppearanceSettings,
  AccountCompositionSettings,
  IncomingMailSettings,
  PerAccountSettings,
} from '@/types/perAccountSettings';

/** Uploaded notification sounds are stored in localStorage, so keep them short. */
export const MAX_CUSTOM_SOUND_BYTES = 512 * 1024;

const DEFAULT_INCOMING: IncomingMailSettings = {
  showAlert: true,
  useSystemNotification: true,
  playSound: false,
  soundType: 'default',
  customSoundName: '',
  customSoundData: '',
};

const DEFAULT_APPEARANCE: AccountAppearanceSettings = {
  cardsViewRows: 2,
  threadingMode: 'threaded',
  defaultSortBy: 'date',
  defaultSortOrder: 'descending',
};

function defaultComposition(): AccountCompositionSettings {
  return {
    autoSaveEveryMinutes: 3,
    confirmKeyboardSend: false,
    enableSpellcheckAsYouType: true,
    composeInHtml: true,
    sendingFormat: 'both',
    lookInLocalAddressBooks: true,
    autoAddOutgoingToCollected: false,
    checkMissingAttachments: true,
    missingAttachmentKeywords: '',
    defaultCc: '',
    defaultBcc: '',
    autoQuoteOnReply: true,
    includeSignatureForReplies: true,
    includeSignatureForForwards: true,
  };
}

export function getDefaultPerAccountSettings(accountId: string): PerAccountSettings {
  return {
    accountId,
    incoming: { ...DEFAULT_INCOMING },
    appearance: { ...DEFAULT_APPEARANCE },
    composition: defaultComposition(),
  };
}

/** Keeps only the keys `defaults` knows, so settings removed from the app drop out of storage. */
function pickKnown<T extends object>(defaults: T, stored: unknown): T {
  if (!stored || typeof stored !== 'object') return { ...defaults };
  const out = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    const value = (stored as Partial<T>)[key];
    if (value !== undefined && typeof value === typeof defaults[key]) out[key] = value as T[keyof T];
  }
  return out;
}

/** Brings settings saved by any earlier version up to the current shape. */
export function normalizePerAccountSettings(accountId: string, stored: unknown): PerAccountSettings {
  const defaults = getDefaultPerAccountSettings(accountId);
  const raw = (stored && typeof stored === 'object' ? stored : {}) as Partial<Record<keyof PerAccountSettings, unknown>>;
  const appearance = pickKnown(defaults.appearance, raw.appearance);
  // "Grouped by sort" was the same as threaded.
  if (appearance.threadingMode !== 'unthreaded') appearance.threadingMode = 'threaded';
  if (appearance.cardsViewRows !== 3) appearance.cardsViewRows = 2;
  const composition = pickKnown(defaults.composition, raw.composition);
  // 'auto' and 'plaintext' were never sent differently from 'both'.
  if (composition.sendingFormat !== 'html') composition.sendingFormat = 'both';
  return {
    accountId,
    incoming: pickKnown(defaults.incoming, raw.incoming),
    appearance,
    composition,
  };
}
