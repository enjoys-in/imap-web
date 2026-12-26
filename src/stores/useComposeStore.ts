import { create } from 'zustand';
import { ComposeMode, buildComposeSeed } from '@/lib/replyBuilder';
import { seedWithPreferences } from '@/lib/compose/composeSeed';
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
  openNew: () => void;
  openReply: (msg: MailMessageMetadata | MailMessage, replyAll?: boolean) => void;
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
};

const OPENED = { isOpen: true, isMinimized: false, attachments: [] as File[], ...SESSION_RESET };

export const useComposeStore = create<ComposeState>((set) => ({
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

  openReply: (msg, replyAll = false) => {
    const mode = replyAll ? 'replyAll' : 'reply';
    const seed = seedWithPreferences(mode, msg);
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
      inReplyTo: seed.inReplyTo ?? undefined,
      references: seed.references ?? undefined,
      threadId: msg.threadId || `thread-${msg.id}`,
    });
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
      references: seed.references ?? undefined,
      threadId: msg.threadId || `thread-${msg.id}`,
    });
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
  addAttachment: (file) => set((s) => ({ attachments: [...s.attachments, file] })),
  removeAttachment: (index) => set((s) => ({ attachments: s.attachments.filter((_, i) => i !== index) })),
}));
