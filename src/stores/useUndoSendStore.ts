import { create } from 'zustand';
import type { ComposeState } from './useComposeStore';

/**
 * The compose window as it was when Send was pressed, so Undo can reopen it
 * intact (`body` is the editor's HTML; the text part is derived when sending).
 */
export type ComposeSnapshot = Pick<
  ComposeState,
  | 'mode' | 'from' | 'to' | 'cc' | 'bcc' | 'subject' | 'body' | 'attachments' | 'originalMessageId' | 'replyTarget'
  | 'inReplyTo' | 'references' | 'threadId' | 'draftId' | 'remindNoReplyDays'
>;

export interface PendingSendEmail {
  id: string;
  subject: string;
  compose: ComposeSnapshot;
}

interface UndoSendState {
  pendingEmail: PendingSendEmail | null;
  secondsRemaining: number;
  totalSeconds: number;
  /**
   * Holds the message for `delaySeconds` (Settings > Compose > Undo send)
   * before `onCommit` sends it. 0 sends at once.
   */
  startPendingSend: (email: PendingSendEmail, onCommit: () => void, delaySeconds: number) => void;
  /** Stops the pending send and returns it, or null if it already went. */
  cancelSend: () => PendingSendEmail | null;
  /** Sends the pending message now. */
  commitNow: () => void;
}

let timer: ReturnType<typeof setInterval> | null = null;
let commit: (() => void) | null = null;

function stopTimer(): void {
  if (timer) clearInterval(timer);
  timer = null;
}

export const useUndoSendStore = create<UndoSendState>((set, get) => {
  const flush = () => {
    stopTimer();
    const run = commit;
    commit = null;
    set({ pendingEmail: null, secondsRemaining: 0 });
    run?.();
  };

  return {
    pendingEmail: null,
    secondsRemaining: 0,
    totalSeconds: 0,

    startPendingSend: (email, onCommit, delaySeconds) => {
      // A message still waiting goes out before the new one starts its countdown.
      if (get().pendingEmail) flush();
      const delay = Math.max(0, Math.round(delaySeconds));
      if (delay === 0) {
        onCommit();
        return;
      }
      commit = onCommit;
      set({ pendingEmail: email, secondsRemaining: delay, totalSeconds: delay });
      timer = setInterval(() => {
        const next = get().secondsRemaining - 1;
        if (next <= 0) flush();
        else set({ secondsRemaining: next });
      }, 1000);
    },

    cancelSend: () => {
      const active = get().pendingEmail;
      stopTimer();
      commit = null;
      set({ pendingEmail: null, secondsRemaining: 0 });
      return active;
    },

    commitNow: () => {
      if (get().pendingEmail) flush();
    },
  };
});
