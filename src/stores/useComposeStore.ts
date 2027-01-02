import { create } from 'zustand';
import { ComposeMode, buildComposeSeed } from '@/lib/replyBuilder';
import { seedWithPreferences } from '@/lib/compose/composeSeed';
import { replaceQuoteInCompose } from '@/lib/compose/editorBridge';
import { loadOriginal, needsOriginal } from '@/lib/compose/originalMessage';
import { downloadMessageAttachments } from '@/lib/attachmentFiles';
import { quotedPart } from '@/lib/replyBuilder';
import { defaultFromForFolder, type ComposeFrom } from '@/lib/compose/composeFrom';
import { useToastStore } from '@/stores/useToastStore';
import { MailMessage, MailMessageMetadata } from '@/types';

export type DraftSyncStatus = 'idle' | 'countdown' | 'saving' | 'saved';

/** The message being replied to or forwarded, so the server can thread it and flag it Answered/Forwarded. */
export interface ComposeReplyTarget {
  folderId: string;
  uid: number;
  kind: 'reply' | 'forward';
}

export interface ComposeState {
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  mode: ComposeMode;
  /** Who it goes out as; unset: the active account. */
  from?: ComposeFrom;
  /**
   * Whether the writer changed anything since the window opened (typed, pasted,
   * changed recipients or subject, attached). An untouched window is never saved
   * as a draft: a signature or quoted original alone is not something to keep.
   */
  edited: boolean;
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  /** Message body as HTML (the rich editor's content). Plain text from older callers is converted on load. */
  body: string;
  originalMessageId?: string;
  replyTarget?: ComposeReplyTarget;
  /** Message-ID header of the message being replied to (sent as In-Reply-To). */
  inReplyTo?: string;
  /** References chain of the message being replied to. */
  references?: string;
  threadId?: string;
  attachments: File[];
  draftId?: string;
  /** "Remind me if no reply in N days" for this message; null = off. */
  remindNoReplyDays: number | null;
  draftStatus: DraftSyncStatus;
  draftCountdown: number;
  lastSavedTime?: string;
  isAttaching: boolean;
  originalLoad?: Promise<void>;
  openNew: () => void;
  openReply: (msg: MailMessageMetadata | MailMessage, replyAll?: boolean, text?: string) => void;
  openForward: (msg: MailMessageMetadata | MailMessage) => void;
  openDraft: (msg: MailMessageMetadata | MailMessage, body: string, attachments: File[]) => void;
  close: () => void;
  toggleMinimize: () => void;
  toggleMaximize: () => void;
  updateFields: (fields: Partial<ComposeState>) => void;
  addAttachment: (file: File) => void;
  removeAttachment: (index: number) => void;
}

const replyTargetOf = (msg: MailMessageMetadata | MailMessage, kind: ComposeReplyTarget['kind']): ComposeReplyTarget | undefined =>
  msg.folderId && msg.uid > 0 ? { folderId: msg.folderId, uid: msg.uid, kind } : undefined;

/** Everything that resets when a compose window opens or closes. */
const SESSION_RESET = {
  from: undefined as ComposeFrom | undefined,
  edited: false,
  originalMessageId: undefined,
  replyTarget: undefined as ComposeReplyTarget | undefined,
  inReplyTo: undefined,
  references: undefined,
  threadId: undefined,
  draftId: undefined,
  remindNoReplyDays: null as number | null,
  draftStatus: 'idle' as DraftSyncStatus,
  draftCountdown: 3,
  lastSavedTime: undefined,
  isAttaching: false,
  originalLoad: undefined as Promise<void> | undefined,
};

const OPENED = { isOpen: true, isMinimized: false, attachments: [] as File[], ...SESSION_RESET };

const ATTACHMENTS_FAILED = {
  title: 'Attachments not added',
  description: 'The original attachments could not be loaded. Attach them again before sending.',
  type: 'error',
} as const;

function warnIfIncomplete(mode: ComposeMode, hasBody: boolean, hasRecipients: boolean): void {
  const { addToast } = useToastStore.getState();
  if (!hasBody) {
    addToast({
      title: 'Original message not loaded',
      description:
        mode === 'replyAll'
          ? 'The quoted text is missing and some people may be left out. Check the recipients before sending.'
          : 'The quoted text is missing. Close this and try again if you need it.',
      type: 'warning',
    });
  } else if (mode === 'replyAll' && !hasRecipients) {
    addToast({
      title: 'Check the recipients',
      description: 'The server did not say who was on Cc, so they may be missing from this reply.',
      type: 'warning',
    });
  }
}

type SeededMode = 'reply' | 'replyAll' | 'forward';

function fillFromOriginal(
  mode: SeededMode,
  msg: MailMessageMetadata | MailMessage,
  seed: ReturnType<typeof seedWithPreferences>,
  get: () => ComposeState,
  set: (partial: Partial<ComposeState>) => void
): void {
  if (!needsOriginal(msg)) return;
  const isCurrent = () => get().isOpen && get().originalLoad === load;

  const fill = async (): Promise<void> => {
    const [original, attachments] = await Promise.all([
      loadOriginal(msg),
      mode === 'forward' ? downloadMessageAttachments(msg).catch(() => null) : [],
    ]);
    if (!isCurrent()) return;
    const full = seedWithPreferences(mode, original.message);
    const quote = quotedPart(full.body);
    if (quote) replaceQuoteInCompose(quote);
    const now = get();
    set({
      to: now.to === seed.to ? full.to : now.to,
      cc: now.cc === seed.cc ? full.cc : now.cc,
      attachments: attachments?.length ? [...attachments, ...now.attachments] : now.attachments,
      originalLoad: undefined,
    });
    warnIfIncomplete(mode, original.hasBody, original.hasRecipients);
    if (!attachments) useToastStore.getState().addToast(ATTACHMENTS_FAILED);
  };

  const load: Promise<void> = fill();
  set({ originalLoad: load });
}

export const useComposeStore = create<ComposeState>((set, get) => ({
  isOpen: false,
  isMinimized: false,
  isMaximized: false,
  mode: 'new',
  to: '',
  cc: '',
  bcc: '',
  subject: '',
  body: '',
  attachments: [],
  ...SESSION_RESET,

  openNew: () => {
    const seed = seedWithPreferences('new');
    set({ ...OPENED, mode: 'new', to: '', cc: seed.cc, bcc: seed.bcc, subject: '', body: seed.body });
  },

  openReply: (msg, replyAll = false, text) => {
    const mode = replyAll ? 'replyAll' : 'reply';
    const seed = seedWithPreferences(mode, msg, text);
    set({
      ...OPENED,
      mode,
      to: seed.to,
      cc: seed.cc,
      bcc: seed.bcc,
      subject: seed.subject,
      body: seed.body,
      originalMessageId: msg.id,
      replyTarget: replyTargetOf(msg, 'reply'),
      from: defaultFromForFolder(msg.folderId),
      inReplyTo: seed.inReplyTo ?? undefined,
      references: seed.references ?? undefined,
      threadId: msg.threadId || `thread-${msg.id}`,
    });
    fillFromOriginal(mode, msg, seed, get, set);
  },

  openForward: (msg) => {
    const seed = seedWithPreferences('forward', msg);
    set({
      ...OPENED,
      mode: 'forward',
      to: seed.to,
      cc: seed.cc,
      bcc: seed.bcc,
      subject: seed.subject,
      body: seed.body,
      originalMessageId: msg.id,
      replyTarget: replyTargetOf(msg, 'forward'),
      from: defaultFromForFolder(msg.folderId),
      references: seed.references ?? undefined,
      threadId: msg.threadId || `thread-${msg.id}`,
    });
    fillFromOriginal('forward', msg, seed, get, set);
  },

  openDraft: (msg, body, attachments) => {
    const seed = buildComposeSeed('editDraft', msg);
    set({
      ...OPENED,
      mode: 'editDraft',
      to: seed.to,
      cc: seed.cc,
      bcc: seed.bcc ?? '',
      subject: seed.subject,
      body,
      attachments,
      inReplyTo: seed.inReplyTo ?? undefined,
      references: seed.references ?? undefined,
      draftId: msg.id,
    });
  },

  close: () => set({ isOpen: false, isMinimized: false, isMaximized: false, ...SESSION_RESET }),
  toggleMinimize: () => set((s) => ({ isMinimized: !s.isMinimized })),
  toggleMaximize: () => set((s) => ({ isMaximized: !s.isMaximized })),
  updateFields: (fields) => set((s) => ({ ...s, ...fields })),
  addAttachment: (file) => set((s) => ({ attachments: [...s.attachments, file], edited: true })),
  removeAttachment: (index) => set((s) => ({ attachments: s.attachments.filter((_, i) => i !== index) })),
}));
