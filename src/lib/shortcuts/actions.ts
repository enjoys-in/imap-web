import { useComposeStore } from '@/stores/useComposeStore';
import { useMailStore } from '@/stores/useMailStore';
import { dispatchMailAction, type MailActionType } from '@/lib/events/mailActionEvents';
import { ROUTES } from '@/constants';
import { findRow, visibleRows } from '@/lib/mailRows';
import { getShortcutAction } from './registry';
import type { ShortcutActionId } from './types';

export interface ShortcutContext {
  toggleHelp: () => void;
  navigate: (href: string) => void;
}

const MAIL_ACTIONS: Partial<Record<ShortcutActionId, MailActionType>> = {
  archive: 'archive',
  delete: 'delete',
  'delete-permanent': 'delete-permanent',
  'toggle-flag': 'toggle-flag',
  'toggle-read': 'toggle-read',
  'mark-read': 'mark-read',
  'mark-unread': 'mark-unread',
};

const ROUTES_BY_ACTION: Partial<Record<ShortcutActionId, string>> = {
  'go-inbox': ROUTES.INBOX,
  'go-calendar': ROUTES.CALENDAR,
  'go-settings': ROUTES.SETTINGS,
};

function focusSearch(): boolean {
  const input = document.querySelector<HTMLInputElement>('input[type="search"], input[placeholder*="Search" i]');
  if (!input) return false;
  input.focus();
  input.select();
  return true;
}

/** Selects the next (+1) or previous (-1) message in the list, wrapping at the ends. */
function stepSelection(delta: 1 | -1): boolean {
  const state = useMailStore.getState();
  const { selectedMailId, selectedMailFolderId, setSelectedMail } = state;
  const rows = visibleRows(state);
  if (rows.length === 0) return false;
  const current = rows.findIndex(
    (m) => m.id === selectedMailId && (!selectedMailFolderId || m.folderId === selectedMailFolderId)
  );
  const next = current < 0 ? (delta > 0 ? 0 : rows.length - 1) : (current + delta + rows.length) % rows.length;
  setSelectedMail(rows[next].id, rows[next].folderId);
  return true;
}

/**
 * Runs a shortcut action. Returns false when it had nothing to act on, so the
 * key press is left to the browser.
 */
export function runShortcutAction(id: ShortcutActionId, ctx: ShortcutContext): boolean {
  const mail = useMailStore.getState();
  const compose = useComposeStore.getState();
  const selected = findRow(mail, mail.selectedMailId, mail.selectedMailFolderId) ?? null;
  if (getShortcutAction(id).needsMessage && !selected) return false;

  const mailAction = MAIL_ACTIONS[id];
  if (mailAction && selected) {
    dispatchMailAction({ action: mailAction, targetEmailId: selected.id, targetEmail: selected });
    return true;
  }
  const route = ROUTES_BY_ACTION[id];
  if (route) {
    ctx.navigate(route);
    return true;
  }

  switch (id) {
    case 'next-message':
      return stepSelection(1);
    case 'previous-message':
      return stepSelection(-1);
    case 'search':
      return focusSearch();
    case 'show-help':
      ctx.toggleHelp();
      return true;
    case 'compose':
      compose.openNew();
      return true;
    case 'undo':
      dispatchMailAction({ action: 'undo' });
      return true;
    case 'snooze':
      if (!selected) return false;
      dispatchMailAction({ action: 'snooze', targetEmailId: selected.id, targetEmail: selected, snoozeUntil: 'tomorrow' });
      return true;
    case 'reply':
    case 'reply-all':
      if (!selected) return false;
      compose.openReply(selected, id === 'reply-all');
      return true;
    case 'forward':
      if (!selected) return false;
      compose.openForward(selected);
      return true;
    default:
      return false;
  }
}
