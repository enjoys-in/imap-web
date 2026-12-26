'use client';

import { create } from 'zustand';
import type { MailFolder, MailMessageMetadata } from '@/types';
import { PAGE_SIZE } from '@/lib/mailSync';
import { readSessions, type AccountSession } from '@/lib/accounts/sessionVault';
import type { UnifiedMessage } from '@/lib/accounts/unifiedInbox';
import { fetchAccountInbox, fetchAccountInboxPage } from '@/lib/api/handlers/unifiedInbox';

export type AccountInboxStatus = 'idle' | 'loading' | 'ready' | 'error' | 'signin';

export interface AccountInbox {
  email: string;
  displayName: string;
  index: number;
  status: AccountInboxStatus;
  error: string | null;
  inbox: Pick<MailFolder, 'id' | 'fullName' | 'unreadCount'> | null;
  messages: UnifiedMessage[];
  page: number;
  hasMore: boolean;
  loadingMore: boolean;
}

interface UnifiedInboxState {
  accounts: AccountInbox[];
  /** Page 1 of every signed-in account's INBOX; `countsOnly` reads just the unread counts. */
  loadInboxes: (options?: { countsOnly?: boolean }) => Promise<void>;
  /** Retries one account. */
  reloadAccount: (email: string) => Promise<void>;
  /** The next page of every account that has older messages. */
  loadOlder: () => Promise<void>;
  patchMessage: (rowKey: string, change: Partial<UnifiedMessage>) => void;
  removeMessage: (rowKey: string) => void;
}

let generation = 0;

const tag = (session: AccountSession, index: number, list: MailMessageMetadata[]): UnifiedMessage[] =>
  list.map((m) => ({
    ...m,
    accountEmail: session.email,
    accountIndex: index,
    rowKey: `${session.email}|${m.folderId}|${m.id}`,
  }));

function freshEntry(session: AccountSession, index: number, held?: AccountInbox): AccountInbox {
  return {
    email: session.email,
    displayName: session.displayName,
    index,
    status: held?.status === 'ready' ? 'ready' : 'idle',
    error: null,
    inbox: held?.inbox ?? null,
    messages: (held?.messages ?? []).map((m) => ({ ...m, accountIndex: index })),
    page: held?.page ?? 0,
    hasMore: held?.hasMore ?? false,
    loadingMore: false,
  };
}

const errorText = (error: unknown) =>
  error instanceof Error && error.message ? error.message : 'This inbox could not be loaded.';

export const useUnifiedInboxStore = create<UnifiedInboxState>((set, get) => {
  const patch = (email: string, change: Partial<AccountInbox>) =>
    set((s) => ({ accounts: s.accounts.map((a) => (a.email === email ? { ...a, ...change } : a)) }));

  const stillCurrent = (run: number, email: string) =>
    run === generation && get().accounts.some((a) => a.email === email);

  async function loadOne(session: AccountSession, index: number, run: number, countsOnly: boolean) {
    if (session.needsSignIn) {
      patch(session.email, { status: 'signin', error: null });
      return;
    }
    const before = get().accounts.find((a) => a.email === session.email);
    if (!countsOnly && before?.status !== 'ready') patch(session.email, { status: 'loading', error: null });
    try {
      const inbox = await fetchAccountInbox(session.token, session.accountId);
      if (!stillCurrent(run, session.email)) return;
      if (!inbox) throw new Error('This account has no INBOX folder.');
      if (countsOnly) {
        patch(session.email, { inbox });
        return;
      }
      const page = await fetchAccountInboxPage(session.token, inbox, 1, PAGE_SIZE);
      if (!stillCurrent(run, session.email)) return;
      patch(session.email, {
        inbox,
        messages: tag(session, index, page),
        page: 1,
        hasMore: page.length >= PAGE_SIZE,
        status: 'ready',
        error: null,
      });
    } catch (error) {
      if (!stillCurrent(run, session.email)) return;
      // A 401 has marked the session by now.
      const expired = readSessions().find((s) => s.email === session.email)?.needsSignIn;
      patch(session.email, expired ? { status: 'signin', error: null } : { status: 'error', error: errorText(error) });
    }
  }

  const editMessages = (rowKey: string, edit: (message: UnifiedMessage) => UnifiedMessage[]) =>
    set((s) => ({
      accounts: s.accounts.map((account) => {
        const before = account.messages.find((m) => m.rowKey === rowKey);
        if (!before) return account;
        const messages = account.messages.flatMap((m) => (m.rowKey === rowKey ? edit(m) : [m]));
        const after = messages.find((m) => m.rowKey === rowKey);
        const unreadDelta = Number(after ? !after.isRead : false) - Number(!before.isRead);
        const inbox = account.inbox && { ...account.inbox, unreadCount: Math.max(0, account.inbox.unreadCount + unreadDelta) };
        return { ...account, messages, inbox };
      }),
    }));

  return {
    accounts: [],

    patchMessage: (rowKey, change) => editMessages(rowKey, (message) => [{ ...message, ...change }]),
    removeMessage: (rowKey) => editMessages(rowKey, () => []),

    loadInboxes: async (options = {}) => {
      const run = ++generation;
      const sessions = readSessions();
      const held = new Map(get().accounts.map((a) => [a.email, a]));
      set({ accounts: sessions.map((s, i) => freshEntry(s, i, held.get(s.email))) });
      await Promise.all(sessions.map((s, i) => loadOne(s, i, run, Boolean(options.countsOnly))));
    },

    reloadAccount: async (email) => {
      const sessions = readSessions();
      const index = sessions.findIndex((s) => s.email === email);
      if (index < 0) return;
      await loadOne(sessions[index], index, generation, false);
    },

    loadOlder: async () => {
      const sessions = readSessions();
      const targets = get().accounts.filter((a) => a.status === 'ready' && a.hasMore && !a.loadingMore && a.inbox);
      const run = generation;
      await Promise.all(
        targets.map(async (account) => {
          const session = sessions.find((s) => s.email === account.email);
          if (!session || !account.inbox) return;
          patch(account.email, { loadingMore: true });
          try {
            const next = account.page + 1;
            const page = await fetchAccountInboxPage(session.token, account.inbox, next, PAGE_SIZE);
            if (!stillCurrent(run, account.email)) return;
            const current = get().accounts.find((a) => a.email === account.email);
            const known = new Set(current?.messages.map((m) => m.rowKey));
            const fresh = tag(session, account.index, page).filter((m) => !known.has(m.rowKey));
            patch(account.email, {
              messages: [...(current?.messages ?? []), ...fresh],
              page: next,
              hasMore: page.length >= PAGE_SIZE,
              loadingMore: false,
            });
          } catch (error) {
            if (stillCurrent(run, account.email)) {
              patch(account.email, { loadingMore: false, status: 'error', error: errorText(error) });
            }
          }
        })
      );
    },
  };
});
