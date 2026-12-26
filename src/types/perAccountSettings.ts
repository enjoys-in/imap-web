/** What happens when new mail arrives in this account's Inbox. */
export interface IncomingMailSettings {
  /** In-app banner (toast) while AirSend is open. */
  showAlert: boolean;
  /** Desktop notification while AirSend is in the background. */
  useSystemNotification: boolean;
  playSound: boolean;
  soundType: 'default' | 'custom';
  /** File name of the uploaded sound, for display. */
  customSoundName: string;
  /** The uploaded sound as a data: URL (kept small, see MAX_CUSTOM_SOUND_BYTES). */
  customSoundData: string;
}

export interface AccountAppearanceSettings {
  cardsViewRows: 2 | 3;
  threadingMode: 'unthreaded' | 'threaded';
  defaultSortBy: 'date' | 'sender' | 'subject' | 'size';
  defaultSortOrder: 'ascending' | 'descending';
}

/** Compose preferences a browser client can honour; see src/lib/compose/composePreferences.ts. */
export interface AccountCompositionSettings {
  /** Save the open draft every N minutes; 0 turns it off. */
  autoSaveEveryMinutes: number;
  /** Ask before sending with Ctrl/Cmd+Enter. */
  confirmKeyboardSend: boolean;
  enableSpellcheckAsYouType: boolean;
  /** Turn **bold**, *italic*, lists, quotes and links into HTML; off sends plain text. */
  composeInHtml: boolean;
  /** With HTML: also send a plain-text alternative ('both') or HTML only. */
  sendingFormat: 'both' | 'html';
  /** Suggest People contacts, not only recent senders, when addressing. */
  lookInLocalAddressBooks: boolean;
  /** Save new recipients to People when a message is sent. */
  autoAddOutgoingToCollected: boolean;
  checkMissingAttachments: boolean;
  /** Extra comma-separated words that mean "there should be an attachment". */
  missingAttachmentKeywords: string;
  defaultCc: string;
  defaultBcc: string;
  autoQuoteOnReply: boolean;
  includeSignatureForReplies: boolean;
  includeSignatureForForwards: boolean;
}

export interface PerAccountSettings {
  accountId: string;
  incoming: IncomingMailSettings;
  appearance: AccountAppearanceSettings;
  composition: AccountCompositionSettings;
}
