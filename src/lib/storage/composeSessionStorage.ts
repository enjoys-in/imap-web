import type { ComposeState } from '@/stores/useComposeStore';
import { isBodyEmpty } from '@/lib/compose/composeBody';
import { toEditorHtml } from '@/lib/compose/htmlText';

/**
 * The open compose window, kept in localStorage so Settings > Start up >
 * "Reopen unsent messages" can bring it back after a reload or restart.
 * Attachments (File objects) cannot be stored; only whether there were any.
 * The body is the editor's HTML; windows saved before the rich editor hold
 * plain text, which is converted when restored.
 */

const STORAGE_KEY = 'airsend_open_compose_v1';

export type SavedCompose = Pick<
  ComposeState,
  'mode' | 'to' | 'cc' | 'bcc' | 'subject' | 'body' | 'originalMessageId' | 'replyTarget' | 'inReplyTo' | 'references' | 'threadId' | 'draftId'
> & { attachmentCount: number; savedAt: number };

export function saveComposeSession(state: ComposeState): void {
  if (typeof window === 'undefined') return;
  const saved: SavedCompose = {
    mode: state.mode,
    to: state.to,
    cc: state.cc,
    bcc: state.bcc,
    subject: state.subject,
    body: state.body,
    originalMessageId: state.originalMessageId,
    replyTarget: state.replyTarget,
    inReplyTo: state.inReplyTo,
    references: state.references,
    threadId: state.threadId,
    draftId: state.draftId,
    attachmentCount: state.attachments.length,
    savedAt: Date.now(),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Storage full or disabled.
  }
}

export function loadComposeSession(): SavedCompose | null {
  if (typeof window === 'undefined') return null;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null') as SavedCompose | null;
    return parsed && typeof parsed.body === 'string' && typeof parsed.to === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export function clearComposeSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** True when the saved window holds something worth reopening. */
export const hasComposeContent = (saved: SavedCompose): boolean =>
  Boolean(saved.to.trim() || saved.subject.trim() || !isBodyEmpty(saved.body) || saved.attachmentCount);

/** The compose-store fields of a saved window. */
export function toComposeFields(saved: SavedCompose): Partial<ComposeState> {
  return {
    mode: saved.mode,
    to: saved.to,
    cc: saved.cc,
    bcc: saved.bcc,
    subject: saved.subject,
    body: toEditorHtml(saved.body),
    originalMessageId: saved.originalMessageId,
    replyTarget: saved.replyTarget,
    inReplyTo: saved.inReplyTo,
    references: saved.references,
    threadId: saved.threadId,
    draftId: saved.draftId,
  };
}
